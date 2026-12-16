import fs from 'node:fs/promises';
import path from 'node:path';

const CONFIG_PATH = path.resolve('profile/config.json');
const DATA_DIR = path.resolve('profile/data');
const OUT_PATH = path.join(DATA_DIR, 'github.json');

const LEVEL_MAP = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4
};

function computeStreaks(days) {
  let longest = 0;
  let longestStart = '';
  let longestEnd = '';
  let run = 0;
  let runStart = '';

  for (const day of days) {
    if (day.contributionCount > 0) {
      if (run === 0) runStart = day.date;
      run += 1;
      if (run >= longest) {
        longest = run;
        longestStart = runStart;
        longestEnd = day.date;
      }
    } else {
      run = 0;
    }
  }

  let current = 0;
  let currentStart = '';
  let currentEnd = '';
  for (let i = days.length - 1; i >= 0; i -= 1) {
    const day = days[i];
    if (day.contributionCount > 0) {
      current += 1;
      currentStart = day.date;
      if (!currentEnd) currentEnd = day.date;
    } else if (i === days.length - 1) {
      // Allow today to have 0 contributions if yesterday had an active streak
      continue;
    } else {
      break;
    }
  }

  return {
    longest,
    longestRange: longest > 0 ? { start: longestStart, end: longestEnd } : null,
    current,
    currentRange: current > 0 ? { start: currentStart, end: currentEnd } : null
  };
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.log('No GITHUB_TOKEN found; skipping GitHub API fetch (render will use existing or sample data).');
    process.exit(0);
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const username = config.username;

  const query = `
    query($login: String!) {
      user(login: $login) {
        avatarUrl(size: 400)
        followers {
          totalCount
        }
        repositories(first: 100, ownerAffiliations: OWNER, isFork: false) {
          totalCount
          nodes {
            stargazerCount
            languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
              edges {
                size
                node {
                  name
                  color
                }
              }
            }
          }
        }
        contributionsCollection {
          totalCommitContributions
          totalPullRequestContributions
          totalIssueContributions
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                contributionCount
                contributionLevel
                date
              }
            }
          }
        }
      }
    }
  `;

  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': `${username}-profile-cards`
    },
    body: JSON.stringify({ query, variables: { login: username } })
  });

  if (!response.ok) {
    throw new Error(`GitHub GraphQL error: ${response.status} ${response.statusText}`);
  }

  const payload = await response.json();
  if (payload.errors?.length) {
    throw new Error(`GitHub GraphQL returned errors: ${JSON.stringify(payload.errors)}`);
  }

  const user = payload.data?.user;
  if (!user) {
    throw new Error(`GitHub user "${username}" not found.`);
  }

  const calendar = user.contributionsCollection.contributionCalendar;
  const weeks = calendar.weeks.slice(-53).map((week) =>
    week.contributionDays.map((day) => ({
      date: day.date,
      count: day.contributionCount,
      level: LEVEL_MAP[day.contributionLevel] ?? 0
    }))
  );

  const flatDays = weeks.flat().map((d) => ({ date: d.date, contributionCount: d.count }));
  const streaks = computeStreaks(flatDays);

  let stars = 0;
  const langMap = new Map();
  let totalBytes = 0;

  for (const repo of user.repositories.nodes) {
    stars += repo.stargazerCount;
    for (const edge of repo.languages.edges) {
      const prev = langMap.get(edge.node.name) || { name: edge.node.name, bytes: 0, color: edge.node.color };
      prev.bytes += edge.size;
      langMap.set(edge.node.name, prev);
      totalBytes += edge.size;
    }
  }

  const rawLangs = Array.from(langMap.values())
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 5);

  // Normalize top languages into integer percentages summing to 100
  const languages = [];
  if (rawLangs.length > 0 && totalBytes > 0) {
    const topSum = rawLangs.reduce((acc, l) => acc + l.bytes, 0);
    let assigned = 0;
    rawLangs.forEach((l, idx) => {
      const pct =
        idx === rawLangs.length - 1
          ? Math.max(0, 100 - assigned)
          : Math.max(1, Math.round((l.bytes / topSum) * 100));
      const clamped = Math.min(pct, 100 - assigned);
      assigned += clamped;
      if (clamped > 0) {
        languages.push({ name: l.name, pct: clamped, color: l.color || '#E1141A' });
      }
    });
  }

  const output = {
    isSample: false,
    fetchedAt: new Date().toISOString(),
    username,
    avatarUrl: user.avatarUrl,
    stats: {
      commits: user.contributionsCollection.totalCommitContributions,
      prs: user.contributionsCollection.totalPullRequestContributions,
      issues: user.contributionsCollection.totalIssueContributions,
      stars,
      repos: user.repositories.totalCount,
      followers: user.followers.totalCount
    },
    totalContributions: calendar.totalContributions,
    streaks,
    languages,
    weeks
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(OUT_PATH, JSON.stringify(output, null, 2));
  console.log(`Saved GitHub data for ${username} to ${OUT_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

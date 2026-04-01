# ToDo3

A minimalistic task management app built around the **"Rule of 3"** — maintain your streak by completing at least 3 tasks each day you choose to open the app.

## Concept

- **3 tasks per day**: Each day you open the app, you're prompted to add at least 3 tasks. Complete them to maintain your streak.
- **No guilt on skip days**: Not opening the app doesn't break your streak — only opening it and failing to complete your tasks does.
- **Multi-profile**: Separate task lists for different contexts (Work, Personal) with time-based auto-switching.
- **Streak tracking**: GitHub-style heatmap and streak counters to visualize consistency.

## Tech Stack

- **Frontend**: [SvelteKit](https://svelte.dev) + [Svelte 5](https://svelte.dev/docs/svelte/overview) (runes)
- **Backend**: [Convex](https://convex.dev) (real-time database + serverless functions)
- **Auth**: [Clerk](https://clerk.com) (authentication + JWT tokens)
- **CSS**: [TailwindCSS 4](https://tailwindcss.com) + CSS custom properties
- **Build**: [Vite](https://vite.dev)

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm
- A [Clerk](https://clerk.com) account
- A [Convex](https://convex.dev) account

### Setup

1. **Clone and install**:
   ```bash
   git clone <repo-url>
   cd ToDo3
   pnpm install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Fill in your Clerk publishable key and Convex URL.

3. **Set up Clerk JWT template**:
   - In your Clerk Dashboard, go to **JWT Templates** → **Create** → **Convex**
   - Name it `convex` (exact, lowercase)

4. **Initialize Convex**:
   ```bash
   npx convex dev
   ```

5. **Start the dev server** (in a separate terminal):
   ```bash
   pnpm dev
   ```

6. Open [http://localhost:5173](http://localhost:5173)

## Features

- Daily task input modal with inspirational quotes
- Task creation, completion, subtasks, and notes
- Push uncompleted tasks to tomorrow
- Recurring tasks (weekly / monthly)
- Multi-profile system with schedule-based auto-switching
- Streak tracking with GitHub-style heatmap
- List view and week view
- History browser with date navigation
- Dark / light theme with OS preference detection
- Semantic toast notifications
- Responsive design

## Project Structure

```
src/
├── routes/
│   ├── login/          # Public sign-in page
│   └── (app)/          # Protected routes (auth required)
│       ├── +page       # Dashboard (today's tasks)
│       ├── settings/   # Profile management
│       └── history/    # Historical view + heatmap
├── lib/
│   ├── stores/         # Svelte 5 rune-based state (auth, profile, toast, theme)
│   ├── components/     # UI components (tasks, profile, streak, modal, toast)
│   └── utils/          # Date helpers, quotes
convex/
├── schema.ts           # Database schema (users, profiles, tasks, dailyLogs, streaks)
├── tasks.ts            # Task CRUD + batch operations
├── profiles.ts         # Profile CRUD
├── users.ts            # User provisioning
├── dailyLogs.ts        # Activity logging
├── streaks.ts          # Streak calculation
└── recurrence.ts       # Recurring task generation
```

## License

MIT

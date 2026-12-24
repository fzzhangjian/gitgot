# GitGot

GitGot is a web catalog of solutions that combine open-source projects from GitHub. Browse published solutions by category or search their titles and descriptions. Each solution can link to the GitHub projects it uses and the original source. The interface is available in Chinese and English.

The app uses Next.js and stores its catalog in Supabase.

## Run locally

1. Install Node.js 24 and npm, then clone the repository and install its dependencies.

   ```bash
   git clone https://github.com/fzzhangjian/gitgot.git
   cd gitgot
   npm ci
   ```

2. Create a Supabase project for development. Run [`supabase-schema.sql`](supabase-schema.sql) once in the Supabase SQL Editor. It creates the tables and seeds categories. To try a populated catalog, use the Table Editor to add a row to `solutions`. Set a unique `slug`, fill in `title_zh` and `description_zh`, select a seeded category, and set `published` to true. To show a GitHub link, add a row to `projects` with that solution's ID, a `project_name`, and a `github_url`.

3. Configure read access for the catalog. The schema leaves [Data API grants and Row Level Security policies](https://supabase.com/docs/guides/api/securing-your-api) to the operator. Give the `anon` role read access to `categories`, published rows in `solutions`, and rows in `projects` whose parent solution is published.

4. Create `.env.local` in the repository root with your development project's URL and publishable key (or legacy `anon` key).

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-publishable-or-legacy-anon-key
   ```

5. Start the development server.

   ```bash
   npm run dev
   ```

## Browse the catalog

- Open [the English catalog](http://localhost:3000/en/solutions) or [the Chinese catalog](http://localhost:3000/zh/solutions).
- Enter a search term or select a category to narrow the results.
- Open a solution to read its details and follow any GitHub project or source links.

## License

[MIT](LICENSE)

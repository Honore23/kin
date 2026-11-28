# kinn Admin

This is a standalone admin web app. It authenticates with the existing Supabase project and only displays review queues when the API confirms that the signed-in user is listed in `ADMIN_USER_IDS`.

## Environment

Set these variables in the admin app's deployment environment:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` (public Supabase anon key; never use a service-role key)
- `VITE_API_URL` (API server origin, without a trailing slash)

The API server must include each administrator's Supabase user ID in `ADMIN_USER_IDS`. The app uses the API's existing CORS configuration.

## Build and deploy

From the monorepo root, build with:

```sh
pnpm --filter @workspace/kin-admin build
```

Deploy `artifacts/kin-admin/dist` as a static site independently of the consumer app. For local development, run `pnpm --filter @workspace/kin-admin dev`.

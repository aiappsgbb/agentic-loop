# Infrastructure - legacy hosting

GitHub Pages hosts the full website at
`https://aiappsgbb.github.io/agentic-loop/`, reached through
`https://aka.ms/agentic-loop`.

The legacy Azure Static Web App hosts only a standalone "We've moved" notice.
Azure Front Door serves that same notice through the `route-site` catch-all
(`/*`); it does not receive a separate copy of the full website.

## Files

| File | Purpose |
|------|---------|
| `frontdoor.bicep` | Front Door profile, endpoint, site origin group/origin and catch-all route. |
| `frontdoor.parameters.json` | Example parameters; supply the portal SWA hostname. |
| `deploy-frontdoor.ps1` | Resolve an existing portal SWA hostname and deploy the template. |
| `legacy-site/index.html` | Self-contained migration notice; no JavaScript, media, fonts, or app dependencies. |
| `legacy-site/staticwebapp.config.json` | Show the notice for old paths and prevent caching/indexing. |

## Provisioning

Authenticate Azure CLI in the intended subscription, then run
`./deploy-frontdoor.ps1` with an existing SWA and the matching resource group,
profile and endpoint names. This provisions routing, not website content.
Publish the notice with the Azure workflow below. Do not upload the Vite
`dist/` directory to the legacy SWA.

## Production releases

`.github/workflows/deploy-afd.yml` runs for changes to the notice, its validator,
or the workflow on `main`, and can also be started manually. It publishes only
`infra/legacy-site/` to `stapp-agentic-loop-livetest` in
`rg-agentic-loop-livetest`, using GitHub OIDC. It neither installs the app's npm
dependencies nor builds the React app; both application and API builds are
disabled in the upload action.

Before upload, `node scripts/validate-legacy-site.mjs` requires exactly
`index.html` and `staticwebapp.config.json`, totaling no more than 16 KiB.
Extra files, directories, symlinks, missing files, or an oversized notice fail
the release. App bundles, playbooks, scenario data, images, and videos must
never be added to this directory.

After deployment, the workflow purges the entire Front Door cache and checks
the root, `/playbooks`, and a former video URL on both public hosts. Each must
return HTTP 200 with exactly the committed notice HTML, not a redirect or old
content. It allows a bounded propagation delay and fails otherwise.

The independent `.github/workflows/deploy.yml` remains the full GitHub Pages
build, including all content and videos, with the `/agentic-loop/` base path.
Its `dist/` output and `public/staticwebapp.config.json` are not Azure inputs.

## Legacy-site migration notice

The persistent notice links to `https://aka.ms/agentic-loop` and works without
JavaScript. There is no countdown, dismiss button, or automatic redirect.
Old page/deep-link URLs return this same notice with HTTP 200; their original
pages and media are no longer hosted on Azure. The fallback intentionally has
no asset exclusions or media redirect routes.

The notice sends `Cache-Control: no-store` and `X-Robots-Tag: noindex, follow`.
It does not rely on `VITE_SHOW_MIGRATION_BANNER` or any app build flag.
To check the artifact and preview its routing locally with the SWA CLI:

```bash
node scripts/validate-legacy-site.mjs
npx @azure/static-web-apps-cli@2.1.0 start infra/legacy-site --port 4280
```

This replacement takes effect only after a successful SWA deployment and cache
purge. A tiny package avoids deploying app content, but does not by itself fix
an Azure service-side deployment failure.

## Retired reference integration

Kratos is no longer part of the portal. On the full GitHub Pages website,
`/reference/kratos`, `/kratos`, and nested legacy paths fall through to the
standard not-found page. On Azure, these paths show the migration notice.
`VITE_KRATOS_BASE` and `VITE_KRATOS_STANDALONE_URL` are no longer used.

After a successful SWA upload, the production workflow lists Front Door routes
and deletes only `route-kratos` and `route-kratos-api` if present. Deletion errors
fail the release. Repeat runs are safe when those routes are already absent.
The remaining `route-site` sends their former paths to the migration notice.

This explicit retirement is required because incremental ARM deployments do not
delete resources omitted from Bicep. Running `deploy-frontdoor.ps1` alone does
not retire old routes; use the production workflow for existing deployments.
The standalone frontend, backend, Entra registration and unused origin groups
are intentionally not deleted or changed by this portal release.

# Deployment and ownership

## Primary public deployment

- Repository: https://github.com/Jameslovecs/senate-atlas
- Website: https://jameslovecs.github.io/senate-atlas/
- Hosting: GitHub Pages from GitHub Actions
- Application requirements: static file hosting only
- Required secrets: none
- Paid services enabled: none

GitHub Pages is available for public repositories on GitHub Free. See the [official documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). The launch uses the free `github.io` HTTPS address, not a purchased domain.

## Release process

1. Review source and data changes.
2. Run `npm run check`, `npm run build`, and `node scripts/verify-build.mjs` locally.
3. Commit and push to `main`.
4. The **Test and deploy** Actions workflow repeats validation, builds, uploads `dist/`, and deploys it to Pages.
5. Verify the workflow succeeds and the public URL loads without authentication.

Pull requests run the build/test job but cannot deploy. Builds use Node 22 and do not run `npm install`, because the app has no package dependencies.

## First-time setup for a fork

Enable Pages with GitHub Actions as its source. If using GitHub CLI:

```sh
gh api --method POST repos/OWNER/REPO/pages -f build_type=workflow
```

For an existing Pages configuration, use the settings UI or the corresponding update endpoint. Do not create a second Pages site for an already configured repository. Set Pages HTTPS enforcement when available.

Update canonical links, Open Graph URLs, GitHub issue links, and exported brief attribution if the repository name changes. All application assets and internal routes are relative, so they work under a project subpath.

## Rollback

Revert the problematic commit in a new commit and push. The workflow redeploys the last-reviewed content. Avoid force-pushing shared history. A data-only rollback can restore the reviewed `data/` files and rebuild.

## Sites mirror

The original prototype's `.openai/hosting.json` is retained for optional deployment to Sites. It contains a project identifier, not an authentication token. Sites publication has its own access setting and source synchronization; it is not driven by the GitHub Pages workflow. The GitHub Pages URL is the portable, user-owned primary deployment.

## Cost controls

No paid plan, custom domain, external model API, billing integration, or database was enabled. The app's runtime cannot incur per-query API costs. If adding such a service later, obtain owner approval before activating billing and keep credentials server-side.

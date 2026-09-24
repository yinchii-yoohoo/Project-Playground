# JAI deployment and rollback

Production source: `main`. The v0.2.0 source snapshot is retained on the `v0.2.0` branch at commit `88358ea35c3cdb33c43908334b42ea1e51d97852`.

Cloudflare Workers Builds deploys the production branch to Worker `jai`. Verify each release in Workers & Pages > jai > Deployments: confirm the build commit, deployment status, and live version before calling it released.

For an immediate runtime rollback, select the prior healthy version in Deployments and use Rollback. For source rollback, the pre-release code is on `v0.1-before-native-ui`. GitHub source changes do not erase local browser data; users should export a backup before changing the domain or clearing browser storage.

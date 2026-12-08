# Observability

The API exposes health endpoints, structured logs, and an admin system view. The reference deployment adds Prometheus, Grafana, Loki, Alloy, and Alertmanager.

## Health endpoints

| Endpoint | Purpose | Dependencies | Status codes |
| --- | --- | --- | --- |
| `GET /live` | Liveness and startup | None | `200` |
| `GET /ready` | Readiness | Database, startup complete, not draining | `200`, `503` |
| `GET /health` | Full status | Database, R2, KLIPY, CNS | `200`, `503` |
| `GET /api/status` | Public minimal status | Same as `/health` | `200`, `503` |

`/health` returns a `status` of `ok`, `degraded`, or `unavailable`, plus per-check latency and check time. It returns `200` when the API is ready even if an optional dependency is degraded, and `503` when the database is unavailable or the process is draining.

`/api/status` omits latency, timestamps, and error detail. Use it for external uptime monitors.

The readiness probe intentionally does not call `/health`. A failed optional dependency must not remove API pods from service.

Checks are cached and share in-flight work, so monitoring polls do not fan out into dependency probes.

## Probes

The Kubernetes deployment uses:

| Probe | Path | Behavior |
| --- | --- | --- |
| Startup | `/live` | Covers database connection retries during boot. Up to 120 seconds. |
| Liveness | `/live` | Never restarts pods because of a dependency outage. |
| Readiness | `/ready` | Returns `503` immediately when draining starts. |

During shutdown the API marks itself draining, waits `SHUTDOWN_DRAIN_MS`, stops accepting connections, and gives in-flight requests up to `SHUTDOWN_TIMEOUT_MS`.

## Logs

The API writes JSON objects to stdout with an `event` field for operational lines. Common events:

| Event | Meaning |
| --- | --- |
| `request_failed` | Unhandled request error. Includes the PostgreSQL error code when present. |
| `rate_limited` | A request hit a named limit. |
| `rate_limit_unavailable` | The rate limit counter could not be written; the request was allowed. |
| `post_image_processed` | Image processing completed. Includes bytes, duration, RSS, and queue state. |
| `post_image_check_failed` | The moderation service failed or timed out. |
| `memory_usage` | Periodic memory snapshot every 10 minutes. |
| `memory_pressure` | Memory above 80 percent of the container limit, logged at most once a minute. |
| `memory_shutdown` | Final memory snapshot during shutdown. |
| `retention_sweep` | Daily retention run with per-rule delete counts. |
| `retention_sweep_unavailable` | Retention could not acquire its lock or run. |
| `push_worker_unavailable` | Push delivery failed to start or reach its dependency. |
| `github_contribution_refresh_failed` | GitHub refresh failed. |
| `cns_logout_unavailable` | Provider logout failed after a local logout. |

Caddy writes JSON access logs to stdout. Route them through the same collector as the API.

## Admin system view

The dashboard's **System status** page polls the API every 15 seconds for:

- Database, R2, CNS, GIF provider, and NSFW scanner probes with latency.
- API process health: uptime, memory, event loop lag, live stream count.
- Database size, connection count, and largest tables.
- Background queue backlogs: voice jobs, media deletions, push deliveries, GitHub jobs.
- Configured integrations.
- Feed event volume and tracked users.
- Community and moderation workload.

The **Overview** page summarizes the same data. Access requires a staff role.

## Prometheus

`fleet/monitoring` configures kube-prometheus-stack, Grafana, Loki, Alloy, and Alertmanager. The ysocial rules focus on the failure mode that has affected production: API memory exhaustion while processing images.

| Alert | Condition | Meaning |
| --- | --- | --- |
| `YsocialApiMemoryHigh` | Working set above 80 percent of the limit for 5 minutes | Memory is not returning to baseline after image work. |
| `YsocialApiMemoryCritical` | Above 90 percent for 2 minutes | One more large image can cause an OOM kill. |
| `YsocialApiContainerRestarted` | Any restart in 10 minutes | Exit code 137 usually means memory. |
| `NodeOomKill` | Kernel OOM kill in the last 5 minutes | A container went over its limit. Correlate with restarts. |

Warnings route to Discord. Critical alerts route to Discord and email.

The API does not expose a Prometheus metrics endpoint. Prometheus scrapes pod and container resource metrics, CloudNativePG, and Traefik. Application-level counters are available through the admin system API.

## Dashboards

`fleet/monitoring/dashboards` contains cluster and database dashboards. The admin dashboard is the place for application-level state; Grafana is the place for cluster, container, and database trends.

## Retention

Retention runs once at startup and then daily. Only one replica runs a sweep at a time through an advisory lock.

| Data | Retention |
| --- | --- |
| Client feed events | 180 days |
| Server feed events | 365 days |
| Resolved reports | 6 months, or 12 months when escalated |
| Resolved appeals and moderation decisions | 12 months |
| Moderation activity | 12 months |
| Deleted account records | 35 days |
| CSAM incidents | 12 months unless held |
| Handled contact messages | 3 months |
| Unhandled contact messages | 12 months |
| Expired sessions, OAuth transactions, invites | Immediately when expired, with a 30 day grace for unredeemed invites |
| Post drafts | 365 days |
| CNS webhook events | 7 days |
| Rate limit rows | 1 day |

## Incident checks

When the API is unhealthy:

1. Check `/live` and `/ready` separately. A failing `/live` is a process problem; a failing `/ready` with a healthy `/live` is usually the database.
2. Check `/health` for R2, CNS, and KLIPY status. `degraded` does not take the API out of service.
3. Search logs for `request_failed`, `rate_limit_unavailable`, and `memory_pressure`.
4. Check the admin system page for queue backlogs and database connections.
5. For memory, compare `memory_pressure` lines with `post_image_processed` and pod restarts. `IMAGE_WORK_CONCURRENCY` and the container memory limit are the primary controls.
6. For connection exhaustion, compare `replicas * DATABASE_POOL_MAX` with PostgreSQL `max_connections`.

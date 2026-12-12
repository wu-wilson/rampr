import { defineRailway, github, postgres, project, service } from "railway/iac";

const repo = "wu-wilson/rampr";

export default defineRailway(() => {
  const db = postgres("Postgres", {
    region: "sfo",
    volume: { allowOnlineResize: true, region: "sfo", sizeMB: 50000 },
  });
  db.deploy = { multiRegionConfig: { sfo: { numReplicas: 1 } } };
  db.networking = { privateNetworkEndpoint: "postgres", tcpProxies: { "5432": null } };

  const web = (name: string, domain: string) =>
    service(name, {
      source: github(repo, { branch: "master", checkSuites: false, rootDirectory: `/${name}` }),
      build: {
        builder: "NIXPACKS",
        buildEnvironment: "V3",
        buildCommand: "npm run build",
        watchPatterns: [`${name}/**`],
      },
      deploy: {
        startCommand: "npm start",
        healthcheckPath: "/",
        healthcheckTimeout: 100,
        restartPolicyType: "ON_FAILURE",
        restartPolicyMaxRetries: 10,
      },
      replicas: { sfo: 1 },
      domains: [domain],
    });

  const cron = (name: string, cronSchedule: string) =>
    service(name, {
      source: github(repo, { branch: "master", checkSuites: false, rootDirectory: `/${name}` }),
      build: {
        builder: "NIXPACKS",
        buildEnvironment: "V3",
        buildCommand: "npm run build",
        watchPatterns: [`${name}/**`],
      },
      deploy: { startCommand: "npm start", cronSchedule, restartPolicyType: "NEVER" },
      replicas: { sfo: 1 },
    });

  return project("rampr", {
    resources: [
      db,
      web("server", "api.rampr.dev"),
      web("client", "rampr.dev"),
      cron("cron-poller", "0 8 * * *"),
      cron("cron-cleanup", "0 9 * * 0"),
    ],
    variables: { managed: false },
  });
});

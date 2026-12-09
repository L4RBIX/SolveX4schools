import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * Standalone everywhere EXCEPT Vercel.
   *
   * `standalone` exists for the Docker path: it emits a self-contained Node
   * server, which is what an on-disk PGlite database and an in-process reducer
   * interval both need, and what data residency forces. See the comment on
   * `serverExternalPackages` below — the two are halves of one decision.
   *
   * Vercel does not want it. It builds its own serverless output and its
   * post-build step reads `.next/next-server.js.nft.json`, a trace manifest
   * that a standalone build does not emit. The deployment therefore compiled
   * 161/161 pages and then died with `ENOENT` on that file, which reads as a
   * missing artefact rather than as two build modes disagreeing.
   *
   * `VERCEL` is set by the platform in every build and at runtime, so this is
   * off exactly where it must be and on everywhere else. Nothing the app does
   * at runtime depends on it: `LEARNING_SWEEP_IN_PROCESS=false` is what makes
   * the sweep request-driven on serverless, and PGlite is unused wherever
   * `DATABASE_URL` is set.
   */
  ...(process.env.VERCEL ? {} : { output: "standalone" as const }),

  /**
   * PGlite must not be bundled.
   *
   * It ships Postgres as WebAssembly plus a node filesystem shim that resolves
   * its own assets from `import.meta.url`. Bundled, those resolutions arrive as
   * URL objects where a path string is expected, and the failure surfaces as
   * `ERR_INVALID_ARG_TYPE` from deep inside the package with no frame naming
   * either our code or the data directory — it reads as a bundler bug rather
   * than a configuration one.
   *
   * `output: "standalone"` above is the other half of the same decision: the
   * app runs as a long-running Node process, which is what an on-disk database
   * and an in-process reducer interval both need.
   */
  serverExternalPackages: ["@electric-sql/pglite"],

  /**
   * The Scratch grader runs in a worker thread that loads two files by path at
   * runtime (`schools/primary/grader/pool.ts`). No import points at them, so
   * the file tracer cannot find them; without this the Check route works in
   * `next dev` and fails with ENOENT in every deployed build.
   */
  outputFileTracingIncludes: {
    // Brackets escaped: the key is a picomatch glob, and a bare `[taskId]` is a
    // character class that matches no route — this include was a no-op, and the
    // grader shipped only because the tracer was copying the whole project.
    "/api/primary/check/\\[taskId\\]": ["./vendor/scratch/grader-worker.cjs", "./vendor/scratch/scratch-grader-vm.cjs"],
  },
  /**
   * The Scratch editor and its library (~160 MB) are static files for the
   * browser; no server code reads them (the grader carries its own costume
   * sizes, `costume-size.ts`). The tracer pulls them into every function
   * anyway through `process.cwd()`, which put the shared Vercel function at
   * 319 MB against a 250 MB limit.
   */
  outputFileTracingExcludes: {
    "/**": ["./public/scratch/**/*"],
  },
  turbopack: {
    root: __dirname,
  },

  /**
   * The Scratch editor (`public/scratch/`, ~160 MB on disk, ~57 MB of it the
   * costume and sound library). Next serves `public/` with `max-age=0`, so
   * every lesson would revalidate every file it touches. What can be cached
   * forever is named by its content:
   *
   *   library/<md5>.<ext>          — the asset's md5 IS its name
   *   static/assets, chunks        — webpack content hashes
   *
   * The entry files keep their names across editor releases (index.html,
   * solvex.js, extension-worker.js) and are revalidated each time — a 304 when
   * nothing changed. See docs/primary/HOSTING.md for a proxy or CDN in front.
   */
  async headers() {
    const forever = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];
    return [
      { source: "/scratch/library/:file*", headers: forever },
      { source: "/scratch/static/assets/:file*", headers: forever },
      { source: "/scratch/chunks/:file*", headers: forever },
      { source: "/scratch/static/blocks-media/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=86400" }] },
    ];
  },
};

export default nextConfig;

# Tests and checks

Run the checks for the project you changed. The commands below match the scripts in each `package.json` or Gradle build.

## API

```sh
cd api
pnpm typecheck
pnpm test
```

`pnpm test` runs `node --test "tests/**/*.test.mjs"`. The suites use `node:test` and connect to the database in `api/.env`.

Most integration suites create a temporary database per test, apply migrations, and drop it afterwards. The database role therefore needs `CREATE DATABASE`. Tests that exercise R2 replace only the HTTP transport with an in-memory bucket; AWS request handling remains real.

Useful targeted runs:

```sh
pnpm test:health
pnpm test:avatars
node --test tests/dms.test.mjs
```

## Web

```sh
cd web
pnpm lint
pnpm typecheck
pnpm test
```

`pnpm test` runs Playwright. The configuration starts Vite on `127.0.0.1:3012` and reuses an existing server outside CI. Browser tests use fake media devices so voice and camera flows can run headless.

Install the Playwright browser once:

```sh
pnpm exec playwright install chromium
```

Pure unit tests in `web/tests/*.test.mjs` use `node:test` and exercise modules such as the DM crypto implementation directly.

## Admin

```sh
cd web-admin
pnpm lint
pnpm typecheck
pnpm build
```

The admin project uses `oxlint` and a TypeScript project build. It has no test suite of its own.

## Android

```sh
cd android
./gradlew :app:assembleDebug
./gradlew :app:testDebugUnitTest
```

Instrumented tests require a connected device or emulator:

```sh
./gradlew :app:connectedDebugAndroidTest
```

## Shared Kotlin module

From `shared`:

```sh
./gradlew :sharedLogic:testAndroidHostTest
./gradlew :sharedLogic:jsTest
./gradlew :sharedLogic:iosSimulatorArm64Test
```

Build artifacts:

```sh
./gradlew :sharedLogic:assemble
./gradlew :sharedLogic:linkReleaseFrameworkIosArm64
./gradlew :sharedLogic:jsBrowserProductionLibraryDistribution
```

## Workers

`nsfwcheck`:

```sh
cd nsfwcheck
python -m pytest
```

`transcription`:

```sh
cd transcription
python -m pytest
```

The transcription tests replace the model with a fake. GPU tests run only when `TRANSCRIBE_TEST_AUDIO` points to a short recording and `-m gpu` is passed.

## Documentation

```sh
cd docs
pnpm docs:build
```

The build fails on broken internal links. Use `pnpm docs:dev` while editing.

Kawaii Nihongo — an N5 Japanese study app (verbs, adjectives, kanji). It runs as a
Next.js web app and ships to Android as a Capacitor APK from the **same** static
export, so the web build and the APK always stay aligned.

## Requirements

To build and install the Android APK you need:

| Tool | Version used here | Notes |
| --- | --- | --- |
| Node.js | v24.15.0 (any 20+) | `npm` ships with it |
| JDK 17 | `D:\dev\jdk17\jdk-17.0.19+10` | set `JAVA_HOME`, or place a `jdk-17*` folder under `D:\dev\jdk17` |
| Android SDK | `D:\Android\Sdk` | set `ANDROID_HOME` if installed elsewhere |
| platform-tools (adb) | `D:\Android\Sdk\platform-tools\adb.exe` | bundled with the SDK |
| Phone | Android with **USB debugging ON** | accept the RSA prompt on first connect |

The deploy scripts fall back to the paths above, so if your JDK/SDK live elsewhere,
set `JAVA_HOME` and `ANDROID_HOME` before running them.

First install the JS dependencies:

```bash
npm install
```

## Build & install on Android

```bash
# 1. Build the web export and copy it into the Android project
npm run build:android

# 2. Assemble the debug APK
npm run apk:debug
# -> android/app/build/outputs/apk/debug/japanese-narumero.apk

# 3a. Install on a connected phone (no rebuild)
npm run install:apk

# 3b. Or do build + sync + assemble + install in one shot
npm run deploy
```

`install:apk` and `deploy` wait for the phone, so plug it in (USB debugging on) when
prompted, then open **Kawaii Nihongo** on the device.

Run the test suite with `npm test`.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

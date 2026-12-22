/** Com ESTANTE_MOCK=1 o app usa um Firestore falso (só para testes locais). */
const mock = process.env.ESTANTE_MOCK === "1";
const alias = { "firebase/firestore": "./tests/fakeFirestore.ts", "@/lib/firebase": "./tests/fakeFirebaseApp.ts", "@/lib/clube": "./tests/fakeClube.ts", "@/lib/conta": "./tests/fakeConta.ts" };

/** @type {import('next').NextConfig} */
const nextConfig = mock
  ? { turbopack: { resolveAlias: alias }, distDir: ".next-mock" }
  : {};

export default nextConfig;

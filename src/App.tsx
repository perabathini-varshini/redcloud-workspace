/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export default function App() {
  return (
    <main className="h-screen w-screen overflow-hidden bg-[#101010]">
      <iframe
        src="/akatsuki-dashboard/newtab.html"
        title="AKATSUKI — The Shinobi Dashboard"
        className="h-full w-full border-0 block bg-[#101010]"
        allow="clipboard-write"
      />
    </main>
  );
}

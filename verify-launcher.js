const { createAppServer } = require("./launcher-server");

async function main() {
  const server = createAppServer();

  await new Promise((resolve) => server.listen(3002, "127.0.0.1", resolve));

  try {
    const home = await fetch("http://127.0.0.1:3002/");
    const health = await fetch("http://127.0.0.1:3002/api/v1/meta/health");
    const preview = await fetch("http://127.0.0.1:3002/api/v1/launch-preview", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: "\uC548\uB155\uD558\uC138\uC694",
        selectedSites: ["google_jp", "google_us"],
      }),
    });

    const previewJson = await preview.json();

    console.log(
      JSON.stringify(
        {
          serverMode: "in-process",
          homeStatus: home.status,
          healthStatus: health.status,
          previewStatus: preview.status,
          previewJson,
        },
        null,
        2,
      ),
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

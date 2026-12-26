export default function manifest() {
  return { name: "Thrift Mirror", short_name: "Mirror", start_url: "/", display: "standalone" as const, background_color: "#f6f7fc", theme_color: "#232f72",
    icons: [192, 512].map(s => ({ src: `/icon-${s}.png`, sizes: `${s}x${s}`, type: "image/png" })) };
}

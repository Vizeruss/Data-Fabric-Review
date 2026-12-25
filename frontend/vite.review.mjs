export default {
  server: { host: "127.0.0.1", open: "/review.html" },
  plugins: [{
    name: "review-download",
    enforce: "pre",
    transform(source, id) {
      if (id.endsWith("/src/main.jsx"))
        return source.replace("window.location.assign(", "window.demoExport(");
    },
  }],
};

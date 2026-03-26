import { defineConfig } from "vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import path from "path";

const getPackageName = (id: string) => {
  const nodeModulesPath = id.split("/node_modules/").pop();

  if (!nodeModulesPath) {
    return null;
  }

  const [first, second] = nodeModulesPath.split("/");
  return first.startsWith("@") ? `${first}/${second}` : first;
};

const matchesPackage = (id: string, packages: string[]) => {
  const packageName = getPackageName(id);
  return packageName ? packages.includes(packageName) : false;
};

const sanitizeChunkName = (value: string) => value.replace(/[^a-zA-Z0-9_-]+/g, "-");

const chunkFromPath = (id: string, marker: string, prefix: string) => {
  const relative = id.split(marker)[1];

  if (!relative) {
    return undefined;
  }

  const parts = relative.split("/").filter(Boolean);

  if (parts.length === 0 || parts[0].startsWith("index.")) {
    return `${prefix}-core`;
  }

  let name = parts[0];

  if (name === "components" && parts[1]) {
    name = parts[1];
  } else if (name.includes(".")) {
    name = name.split(".")[0];
  }

  return `${prefix}-${sanitizeChunkName(name)}`;
};

const manualChunks = (id: string) => {
  if (id.includes("/src/features/pages/Dashboard/Analytics/")) {
    return chunkFromPath(id, "/src/features/pages/Dashboard/Analytics/", "analytics");
  }

  if (id.includes("/src/features/pages/Dashboard/OutreachBot/")) {
    return chunkFromPath(id, "/src/features/pages/Dashboard/OutreachBot/", "outreach-bot");
  }

  if (id.includes("/src/features/pages/Dashboard/QualifiedLead/")) {
    return chunkFromPath(id, "/src/features/pages/Dashboard/QualifiedLead/", "qualified-lead");
  }

  if (id.includes("/src/features/pages/Dashboard/HomePage/")) {
    return chunkFromPath(id, "/src/features/pages/Dashboard/HomePage/", "home");
  }

  if (id.includes("/src/features/pages/Dashboard/CampaignList/")) {
    return chunkFromPath(id, "/src/features/pages/Dashboard/CampaignList/", "campaign-list");
  }

  if (id.includes("/src/features/pages/Settings/")) {
    return chunkFromPath(id, "/src/features/pages/Settings/", "settings");
  }

  if (id.includes("/src/features/layouts/DashboardLayout/")) {
    return chunkFromPath(id, "/src/features/layouts/DashboardLayout/", "dashboard-layout");
  }

  if (!id.includes("node_modules")) {
    return undefined;
  }

  if (matchesPackage(id, ["react", "react-dom", "react-router", "react-router-dom", "react-redux"])) {
    return "vendor-react";
  }

  if (matchesPackage(id, ["highcharts", "highcharts-react-official", "recharts", "d3", "react-tooltip"])) {
    return "vendor-charts";
  }

  if (matchesPackage(id, ["@mui/material", "@emotion/react", "@emotion/styled", "@radix-ui/react-dialog"])) {
    return "vendor-ui";
  }

  if (matchesPackage(id, ["@xyflow/react", "@dnd-kit/core", "@dnd-kit/sortable", "@dnd-kit/utilities"])) {
    return "vendor-flow";
  }

  if (matchesPackage(id, ["aws-amplify", "@aws-sdk/client-ses", "google-auth-library", "@reduxjs/toolkit"])) {
    return "vendor-auth";
  }

  if (matchesPackage(id, ["lottie-react", "lottie-web", "framer-motion"])) {
    return "vendor-motion";
  }

  return "vendor";
};

export default defineConfig({
    legacy: {
      inconsistentCjsInterop: true,
    },
    optimizeDeps: {
      include: [
        "react",
        "react-dom",
        "lottie-react",
        "react-tooltip",
        "@mui/material",
        "@xyflow/react",
        "highcharts",
        "recharts",
        "@reduxjs/toolkit",
        "d3",
      ],
    },

    plugins: [
      react(),
      babel({ presets: [reactCompilerPreset()], sourceMap: false }),
    ],
    build: {
      chunkSizeWarningLimit: 500,
      rolldownOptions: {
        output: {
          manualChunks,
        },
      },
    },
    css: {
      preprocessorOptions: {
        scss: {},
      },
    },
    resolve: {
      dedupe: ["react", "react-dom"],
      alias: [
        {
          find: /^lottie-web$/,
          replacement: "lottie-web/build/player/lottie_light",
        },
        {
          find: "@app",
          replacement: path.resolve(__dirname, "./src/app"),
        },
        {
          find: "@assets",
          replacement: path.resolve(__dirname, "./src/app/assets"),
        },
        {
          find: "@components",
          replacement: path.resolve(__dirname, "./src/app/components"),
        },
        {
          find: "@context",
          replacement: path.resolve(__dirname, "./src/app/context"),
        },
        {
          find: "@hooks",
          replacement: path.resolve(__dirname, "./src/app/hooks"),
        },
        {
          find: "@services",
          replacement: path.resolve(__dirname, "./src/app/services"),
        },
        {
          find: "@store",
          replacement: path.resolve(__dirname, "./src/app/store"),
        },
        {
          find: "@wrappers",
          replacement: path.resolve(__dirname, "./src/app/wrappers"),
        },
        {
          find: "@features",
          replacement: path.resolve(__dirname, "./src/features"),
        },
        {
          find: "@utils",
          replacement: path.resolve(__dirname, "./src/utils"),
        },
        {
          find: "@theme",
          replacement: path.resolve("./src/utils/styles/theme"),
        },
        {
          find: "@utilities",
          replacement: path.resolve("./src/utils/styles/utilities"),
        },
        {
          find: "@typography",
          replacement: path.resolve("./src/utils/styles/utilities/typography"),
        },
        {
          find: "@",
          replacement: path.resolve(__dirname, "./src"),
        },
      ],
    },
    preview: {
      host: true,
      port: 5173,
    },
});

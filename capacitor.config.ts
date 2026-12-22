import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  // Never change the id: a new one is a new app without the old saves.
  appId: "app.critterdash.game",
  appName: "Critter Dash",
  webDir: "dist",
  // Shown before the page is drawn: the load screen's top colour.
  android: { backgroundColor: "#2f9bf0" },
  // Hidden from the start. Its default handling of the insets stays: it lets
  // the page draw under the cutout and shrinks it above the keyboard.
  plugins: { SystemBars: { hidden: true } },
};

export default config;

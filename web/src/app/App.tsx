import { useState } from "react";
import { Screen } from "../design/Screen";
import { InventoryScreen } from "../features/inventory/InventoryScreen";
import { PlacesScreen } from "../features/places/PlacesScreen";
import { SettingsScreen } from "../features/settings/SettingsScreen";
import { TabBar, type TabId } from "./TabBar";

export default function App() {
  const [tab, setTab] = useState<TabId>("inventory");

  return (
    <div className="relative h-[100dvh] overflow-hidden bg-system-bg text-label">
      <main className="h-full">
        {tab === "inventory" ? (
          <Screen title="Armario">
            <InventoryScreen />
          </Screen>
        ) : null}
        {tab === "places" ? (
          <Screen title="Lugares">
            <PlacesScreen />
          </Screen>
        ) : null}
        {tab === "settings" ? (
          <Screen title="Ajustes">
            <SettingsScreen />
          </Screen>
        ) : null}
      </main>

      <TabBar value={tab} onChange={setTab} />
    </div>
  );
}

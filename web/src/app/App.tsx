import { useState } from "react";
import { Screen } from "../design/Screen";
import { InventoryScreen } from "../features/inventory/InventoryScreen";
import { PlacesScreen } from "../features/places/PlacesScreen";
import { SettingsScreen } from "../features/settings/SettingsScreen";
import { useApiData } from "../lib/useGarments";
import { TabBar, type TabId } from "./TabBar";

export default function App() {
  const [tab, setTab] = useState<TabId>("inventory");
  const { users, places, garments, loading, error, refresh } = useApiData();

  return (
    <div className="relative h-[100dvh] overflow-hidden bg-system-bg text-label">
      <main className="h-full">
        {tab === "inventory" ? (
          <Screen title="Armario">
            <InventoryScreen garments={garments} places={places} users={users} loading={loading} error={error} onRefresh={() => void refresh()} />
          </Screen>
        ) : null}
        {tab === "places" ? (
          <Screen title="Lugares">
            <PlacesScreen places={places} garments={garments} onRefresh={() => void refresh()} />
          </Screen>
        ) : null}
        {tab === "settings" ? (
          <Screen title="Ajustes">
            <SettingsScreen garmentsCount={garments.length} placesCount={places.length} />
          </Screen>
        ) : null}
      </main>

      <TabBar value={tab} onChange={setTab} />
    </div>
  );
}

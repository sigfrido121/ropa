import { useEffect, useState } from "react";
import { api } from "../../api";
import { GroupedList, Row } from "../../design/GroupedList";

export function SettingsScreen({ garmentsCount, placesCount }: { garmentsCount: number; placesCount: number }) {
  const [stats, setStats] = useState<any>(null);
  useEffect(() => { void api.stats().then(setStats).catch(() => {}); }, []);

  return (
    <>
      <GroupedList footer="La base de datos y las fotos viven en el servidor (VPS). La web y el bot de Telegram usan la misma fuente.">
        <Row title="Prendas" value={String(garmentsCount)} />
        <Row title="Lugares" value={String(placesCount)} />
        <Row title="Eventos (7 días)" value={String(stats?.events7d ?? "—")} last />
      </GroupedList>

      <GroupedList footer="Estadísticas simples para entender el uso.">
        {(stats?.byOwner ?? []).map((r: any, i: number, arr: any[]) => (
          <Row key={`o-${r.name}`} title={`Prendas de ${r.name}`} value={String(r.count)} last={i === arr.length - 1 && !(stats?.byState?.length)} />
        ))}
        {(stats?.byState ?? []).map((r: any, i: number, arr: any[]) => (
          <Row key={`s-${r.name}`} title={`Estado: ${labelState(r.name)}`} value={String(r.count)} last={i === arr.length - 1} />
        ))}
        {!stats ? <Row title="Cargando estadísticas…" last /> : null}
      </GroupedList>

      <GroupedList footer="Los datos no quedan solo en el iPhone: hay copia en el servidor y backup de la base.">
        <Row title="Respaldo" subtitle="SQLite + fotos en /data (servidor)" onClick={() => { window.location.href = '/api/export'; }} />
        <Row title="Exportar JSON" subtitle="Descarga datos para análisis externo" onClick={() => { window.location.href = '/api/export'; }} />
        <Row title="Sincronización" subtitle="Web y Telegram comparten la misma base" last />
      </GroupedList>

      <GroupedList>
        <Row title="Ropa" value="0.2.0" />
        <Row title="Versión web" subtitle="Servidor + backup" last />
      </GroupedList>
    </>
  );
}

function labelState(s: string) {
  return ({ clean: "Limpia", probablyDirty: "Prob. sucia", dirty: "Sucia", washing: "Lavando", dryCleaner: "Tintorería", lent: "Prestada" } as any)[s] ?? s;
}

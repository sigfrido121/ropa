import { GroupedList, Row } from "../../design/GroupedList";

export function SettingsScreen() {
  return (
    <>
      <GroupedList footer="Sin servidor, la copia de seguridad es lo único que te protege de que iOS libere espacio. Fase 4.">
        <Row title="Exportar copia" value="Pronto" navigable />
      </GroupedList>

      <GroupedList footer="Todo vive en este dispositivo. No se sincroniza con nada por ahora.">
        <Row title="Este dispositivo" subtitle="Los datos no salen del teléfono" />
        <Row title="Instalada como app" subtitle="Sin barra de Safari" last />
      </GroupedList>

      <GroupedList>
        <Row title="Ropa" value="0.0.0" />
        <Row title="Versión web" subtitle="Armazón — Fase 0" last />
      </GroupedList>
    </>
  );
}

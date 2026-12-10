import { GroupedList, Row } from "../../design/GroupedList";
import { PinIcon, PlusIcon } from "../../design/icons";

/** Static on purpose: Phase 1 swaps these for the seeded rows coming out of Dexie. */
const PLACES = [
  { id: "home", name: "Casa", kind: "Lugar fijo" },
  { id: "second", name: "Segunda residencia", kind: "Lugar fijo" },
  { id: "backpack", name: "Mochila", kind: "Contenedor" },
];

export function PlacesScreen() {
  return (
    <>
      <GroupedList footer="Un contenedor se puede mover con todo lo que tiene adentro. Eso llega en la Fase 3.">
        {PLACES.map((place, index) => (
          <Row
            key={place.id}
            title={place.name}
            subtitle={place.kind}
            icon={<PinIcon className="h-[22px] w-[22px]" />}
            navigable
            last={index === PLACES.length - 1}
          />
        ))}
      </GroupedList>

      <GroupedList>
        <Row title="Nuevo lugar" icon={<PlusIcon className="h-[22px] w-[22px]" />} />
      </GroupedList>
    </>
  );
}

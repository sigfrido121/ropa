import { useCallback, useEffect, useState } from "react";
import { api, type Garment, type Place, type User } from "../api";

export function useApiData() {
  const [users, setUsers] = useState<User[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [garments, setGarments] = useState<Garment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const [u, p, g] = await Promise.all([api.users(), api.places(), api.garments()]);
      setUsers(u); setPlaces(p); setGarments(g);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error cargando datos");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);
  return { users, places, garments, loading, error, refresh, setGarments, setPlaces, setUsers };
}

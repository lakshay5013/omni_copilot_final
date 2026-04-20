import { useEffect, useState } from "react";
import { fetchAgents } from "../services/agentService";

export function useAgent() {
  const [agents, setAgents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function run() {
      try {
        const data = await fetchAgents();
        if (active) {
          setAgents(data);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load agents. Is the backend running?"
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void run();
    return () => {
      active = false;
    };
  }, []);

  return { agents, loading, error };
}

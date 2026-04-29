"use client";
import { useState } from "react";
import { BrainDump } from "@/components/BrainDump";

interface Client { id: string; name: string; company?: string | null }

export function BrainDumpWrapper({ initialClients }: { initialClients: Client[] }) {
  const [clients, setClients] = useState(initialClients);

  function handleClientCreated(newClient: Client) {
    setClients(prev => [newClient, ...prev]);
  }

  return (
    <BrainDump
      clients={clients}
      onClientCreated={handleClientCreated}
    />
  );
}

"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Taxi from "@/icons/Taxi";
import Wrench from "@/icons/Wrench";
import Truck from "@/icons/Truck";
import Soap from "@/icons/Soap";
import {
  computeDriverMetrics,
  fetchAllDriverMetricsRaw,
  RawMetricsDataset,
} from "../api/DriverMetricsRequester";
import DriverMetricsDashboard from "./DriverMetricsDashboard";

type SelectedServiceView = "hub" | "driver";

const MetricsHubView: React.FC = () => {
  const [selectedService, setSelectedService] =
    useState<SelectedServiceView>("hub");
  const [dataset, setDataset] = useState<RawMetricsDataset | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadMetrics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAllDriverMetricsRaw();
      setDataset(data);
    } catch (err) {
      console.error("[MetricsHubView] Error loading Firestore metrics:", err);
      setError(
        "No se pudieron cargar las métricas desde Firestore. Verifica tus permisos de administrador o intenta de nuevo.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMetrics();
  }, [loadMetrics]);

  const driverPreview = useMemo(() => {
    if (!dataset) return null;
    return computeDriverMetrics(dataset, "all", "all");
  }, [dataset]);

  if (selectedService === "driver" && dataset) {
    return (
      <DriverMetricsDashboard
        dataset={dataset}
        loading={loading}
        onRefresh={loadMetrics}
        onBack={() => setSelectedService("hub")}
      />
    );
  }

  const upcomingServices = [
    {
      key: "mechanic",
      title: "Mecánico",
      description:
        "Métricas de auxilio mecánico, subservicios (batería, llantas, escaneo OBD) y rangos de precios.",
      icon: <Wrench />,
      accent: "#6366f1",
    },
    {
      key: "tow",
      title: "Remolque / Grúa",
      description:
        "Solicitudes de grúa, distancia promedio de traslado, tiempos de respuesta y tickets.",
      icon: <Truck />,
      accent: "#f59e0b",
    },
    {
      key: "carwash",
      title: "Lavadero",
      description:
        "Reservas de lavado, planes contratados, lavaderos activos y ticket promedio por vehículo.",
      icon: <Soap />,
      accent: "#0ea5e9",
    },
  ];

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 26,
        paddingBottom: 40,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <span
            style={{
              display: "inline-block",
              background: "#dcfce7",
              color: "#043c40",
              fontSize: 12,
              fontWeight: 800,
              padding: "4px 12px",
              borderRadius: 999,
              marginBottom: 8,
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}
          >
            Panel Analítico en Vivo
          </span>
          <h1
            className="text | big bold"
            style={{ margin: 0, color: "#0e1724", lineHeight: 1.15 }}
          >
            Métricas de la Plataforma
          </h1>
          <p
            style={{
              marginTop: 6,
              marginBottom: 0,
              color: "#64748b",
              fontSize: 14.5,
            }}
          >
            Selecciona un servicio para explorar sus gráficos y KPIs directos
            desde Firestore.
          </p>
        </div>

        <button
          type="button"
          onClick={loadMetrics}
          disabled={loading}
          style={{
            background: "#043c40",
            color: "#07e580",
            border: "none",
            borderRadius: 12,
            padding: "10px 18px",
            fontSize: 13.5,
            fontWeight: 700,
            cursor: loading ? "wait" : "pointer",
          }}
        >
          {loading ? "Sincronizando Firestore..." : "↻ Actualizar datos"}
        </button>
      </div>

      {error && (
        <div
          style={{
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#991b1b",
            borderRadius: 14,
            padding: "14px 18px",
            fontSize: 13.5,
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      {/* Hero Featured Card: Conductor */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => {
          if (dataset) setSelectedService("driver");
        }}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && dataset) {
            e.preventDefault();
            setSelectedService("driver");
          }
        }}
        style={{
          background:
            "linear-gradient(135deg, #043c40 0%, #075b57 55%, #0c7468 100%)",
          color: "#ffffff",
          borderRadius: 24,
          padding: "28px 30px",
          border: "2px solid #07e580",
          boxShadow: "0 18px 40px rgba(4, 60, 64, 0.22)",
          cursor: dataset ? "pointer" : "wait",
          position: "relative",
          overflow: "hidden",
          transition: "transform 160ms ease, box-shadow 160ms ease",
        }}
      >
        {/* Decorative subtle glow */}
        <div
          style={{
            position: "absolute",
            right: -60,
            top: -60,
            width: 240,
            height: 240,
            borderRadius: "50%",
            background: "rgba(7, 229, 128, 0.14)",
            pointerEvents: "none",
          }}
        />

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 20,
            position: "relative",
            zIndex: 1,
          }}
        >
          <div
            style={{
              display: "flex",
              gap: 18,
              alignItems: "center",
              maxWidth: 640,
            }}
          >
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: 20,
                background: "#07e580",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                boxShadow: "0 8px 20px rgba(7, 229, 128, 0.35)",
              }}
            >
              <div style={{ width: 36, height: 36, fill: "#043c40" }}>
                <Taxi />
              </div>
            </div>

            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  marginBottom: 6,
                }}
              >
                <span
                  style={{
                    background: "rgba(7, 229, 128, 0.2)",
                    color: "#07e580",
                    border: "1px solid rgba(7, 229, 128, 0.45)",
                    fontSize: 11.5,
                    fontWeight: 800,
                    padding: "3px 10px",
                    borderRadius: 999,
                    textTransform: "uppercase",
                  }}
                >
                  ● Servicio Activo
                </span>
                <span
                  style={{ fontSize: 12.5, color: "#b4fcc7", fontWeight: 600 }}
                >
                  Firestore en tiempo real
                </span>
              </div>
              <h2 style={{ fontSize: 26, fontWeight: 800, margin: 0 }}>
                Servicio de Conductor
              </h2>
              <p
                style={{
                  fontSize: 14,
                  color: "rgba(255,255,255,0.85)",
                  marginTop: 6,
                  marginBottom: 0,
                  lineHeight: 1.45,
                }}
              >
                Analítica completa de solicitudes, todos los estados, tickets y
                ticket promedio, propuestas, usuarios registrados, ingresos a la
                app, conductores conectados y postulaciones para ser conductor.
              </p>
            </div>
          </div>

          <div
            style={{
              background: "#07e580",
              color: "#043c40",
              borderRadius: 14,
              padding: "12px 22px",
              fontSize: 14.5,
              fontWeight: 800,
              alignSelf: "center",
              boxShadow: "0 6px 18px rgba(7, 229, 128, 0.35)",
              whiteSpace: "nowrap",
            }}
          >
            {loading && !driverPreview
              ? "Cargando datos..."
              : "Ver métricas de Conductor →"}
          </div>
        </div>

        {/* Live preview strip */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: 12,
            marginTop: 24,
            paddingTop: 20,
            borderTop: "1px solid rgba(255,255,255,0.16)",
            position: "relative",
            zIndex: 1,
          }}
        >
          {[
            {
              label: "Solicitudes",
              value: driverPreview
                ? driverPreview.totalRequests.toLocaleString("es-BO")
                : "—",
            },
            {
              label: "Finalizados (Tickets)",
              value: driverPreview
                ? driverPreview.statusFinished.toLocaleString("es-BO")
                : "—",
            },
            {
              label: "Ticket Promedio",
              value: driverPreview
                ? `Bs. ${driverPreview.avgTicketBs.toFixed(1)}`
                : "—",
            },
            {
              label: "Usuarios Registrados",
              value: driverPreview
                ? driverPreview.totalUsers.toLocaleString("es-BO")
                : "—",
            },
            {
              label: "Conductores GPS",
              value: driverPreview
                ? `${driverPreview.driversEverConnectedGps} (${driverPreview.driversOnlineNow5m} online)`
                : "—",
            },
            {
              label: "Postulaciones",
              value: driverPreview
                ? `${driverPreview.driverAppsTotal} (${driverPreview.driverAppsPending} pend.)`
                : "—",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                background: "rgba(0, 0, 0, 0.22)",
                borderRadius: 12,
                padding: "11px 14px",
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  color: "#b4fcc7",
                  fontWeight: 700,
                  textTransform: "uppercase",
                }}
              >
                {stat.label}
              </div>
              <div style={{ fontSize: 19, fontWeight: 800, marginTop: 3 }}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Upcoming services section */}
      <div>
        <h3
          style={{
            fontSize: 15,
            fontWeight: 800,
            color: "#475569",
            marginBottom: 14,
            textTransform: "uppercase",
            letterSpacing: "0.04em",
          }}
        >
          Otros Servicios (Próxima etapa)
        </h3>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 16,
          }}
        >
          {upcomingServices.map((svc) => (
            <div
              key={svc.key}
              style={{
                background: "#ffffff",
                borderRadius: 18,
                padding: "20px 22px",
                border: "1px dashed #cbd5e1",
                opacity: 0.85,
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 14,
                    background: "#f1f5f9",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <div style={{ width: 24, height: 24, fill: svc.accent }}>
                    {svc.icon}
                  </div>
                </div>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "4px 10px",
                    borderRadius: 999,
                    background: "#f1f5f9",
                    color: "#64748b",
                  }}
                >
                  Próximamente
                </span>
              </div>
              <div>
                <h4
                  style={{
                    fontSize: 17,
                    fontWeight: 800,
                    color: "#0e1724",
                    margin: 0,
                  }}
                >
                  {svc.title}
                </h4>
                <p
                  style={{
                    fontSize: 13,
                    color: "#64748b",
                    marginTop: 6,
                    marginBottom: 0,
                    lineHeight: 1.45,
                  }}
                >
                  {svc.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MetricsHubView;

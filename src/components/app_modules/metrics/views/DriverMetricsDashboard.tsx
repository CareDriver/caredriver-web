"use client";

import React, { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  computeDriverMetrics,
  MetricsDateRange,
  RawMetricsDataset,
} from "../api/DriverMetricsRequester";

interface DriverMetricsDashboardProps {
  dataset: RawMetricsDataset;
  loading: boolean;
  onRefresh: () => void;
  onBack: () => void;
}

const DATE_RANGE_OPTIONS: { value: MetricsDateRange; label: string }[] = [
  { value: "7d", label: "7 días" },
  { value: "30d", label: "30 días" },
  { value: "90d", label: "90 días" },
  { value: "all", label: "Todo el historial" },
];

const DRIVER_STATUS_BADGE: Record<
  "online" | "recent" | "today" | "week" | "older",
  { label: string; bg: string; color: string; dot: string }
> = {
  online: {
    label: "Online (<5m)",
    bg: "#dcfce7",
    color: "#166534",
    dot: "#22c55e",
  },
  recent: {
    label: "Reciente (<30m)",
    bg: "#fef9c3",
    color: "#854d0e",
    dot: "#eab308",
  },
  today: {
    label: "Hoy (<24h)",
    bg: "#e0f2fe",
    color: "#075985",
    dot: "#0ea5e9",
  },
  week: {
    label: "Esta semana",
    bg: "#ede9fe",
    color: "#5b21b6",
    dot: "#8b5cf6",
  },
  older: {
    label: "Hace +7 días",
    bg: "#f1f5f9",
    color: "#475569",
    dot: "#94a3b8",
  },
};

function formatTimeAgo(ms: number, nowMs: number): string {
  const diffMin = Math.max(0, Math.floor((nowMs - ms) / 60000));
  if (diffMin < 1) return "Hace instantes";
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `Hace ${diffH} h`;
  const diffD = Math.floor(diffH / 24);
  return `Hace ${diffD} día${diffD === 1 ? "" : "s"}`;
}

function formatBs(amount: number): string {
  return `Bs. ${amount.toLocaleString("es-BO", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

interface KpiCardProps {
  title: string;
  value: string;
  subtitle: string;
  badge?: string;
  accent?: string;
  highlight?: boolean;
}

const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  subtitle,
  badge,
  accent = "#043c40",
  highlight = false,
}) => (
  <div
    style={{
      background: highlight
        ? "linear-gradient(135deg, #043c40 0%, #075b57 100%)"
        : "#ffffff",
      color: highlight ? "#ffffff" : "#0e1724",
      borderRadius: 16,
      padding: "18px 20px",
      border: highlight ? "1px solid #07e580" : "1px solid #e5e7eb",
      boxShadow: highlight
        ? "0 10px 26px rgba(4, 60, 64, 0.16)"
        : "0 2px 10px rgba(15, 23, 42, 0.04)",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      gap: 8,
      position: "relative",
      overflow: "hidden",
    }}
  >
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: 4,
        background: highlight ? "#07e580" : accent,
      }}
    />
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 8,
      }}
    >
      <span
        style={{
          fontSize: 12.5,
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: "0.04em",
          color: highlight ? "#b4fcc7" : "#64748b",
        }}
      >
        {title}
      </span>
      {badge && (
        <span
          style={{
            fontSize: 11.5,
            fontWeight: 700,
            padding: "3px 9px",
            borderRadius: 999,
            background: highlight ? "rgba(7, 229, 128, 0.18)" : "#f0fdf4",
            color: highlight ? "#07e580" : "#047857",
            whiteSpace: "nowrap",
          }}
        >
          {badge}
        </span>
      )}
    </div>
    <div
      style={{
        fontSize: 30,
        fontWeight: 800,
        lineHeight: 1.1,
        letterSpacing: "-0.02em",
      }}
    >
      {value}
    </div>
    <div
      style={{
        fontSize: 12.5,
        color: highlight ? "rgba(255,255,255,0.82)" : "#64748b",
        lineHeight: 1.35,
      }}
    >
      {subtitle}
    </div>
  </div>
);

interface ChartCardProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  rightSlot?: React.ReactNode;
}

const ChartCard: React.FC<ChartCardProps> = ({
  title,
  subtitle,
  children,
  rightSlot,
}) => (
  <div
    style={{
      background: "#ffffff",
      borderRadius: 18,
      padding: "20px 22px",
      border: "1px solid #e5e7eb",
      boxShadow: "0 2px 12px rgba(15, 23, 42, 0.04)",
      display: "flex",
      flexDirection: "column",
      gap: 14,
    }}
  >
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        flexWrap: "wrap",
        gap: 10,
      }}
    >
      <div>
        <h3
          style={{
            fontSize: 16,
            fontWeight: 800,
            color: "#0e1724",
            margin: 0,
          }}
        >
          {title}
        </h3>
        {subtitle && (
          <p
            style={{
              fontSize: 12.5,
              color: "#64748b",
              marginTop: 3,
              marginBottom: 0,
            }}
          >
            {subtitle}
          </p>
        )}
      </div>
      {rightSlot}
    </div>
    <div>{children}</div>
  </div>
);

const DriverMetricsDashboard: React.FC<DriverMetricsDashboardProps> = ({
  dataset,
  loading,
  onRefresh,
  onBack,
}) => {
  const [dateRange, setDateRange] = useState<MetricsDateRange>("all");
  const [locationFilter, setLocationFilter] = useState<string>("all");

  const metrics = useMemo(
    () => computeDriverMetrics(dataset, dateRange, locationFilter),
    [dataset, dateRange, locationFilter],
  );

  const nonZeroStatuses = useMemo(
    () => metrics.statusBreakdown.filter((s) => s.count > 0),
    [metrics.statusBreakdown],
  );

  const driverAppsPie = useMemo(
    () =>
      [
        {
          name: "Aprobadas",
          value: metrics.driverAppsApproved,
          color: "#07e580",
        },
        {
          name: "Pendientes",
          value: metrics.driverAppsPending,
          color: "#f59e0b",
        },
        {
          name: "Rechazadas",
          value: metrics.driverAppsRejected,
          color: "#ef4444",
        },
      ].filter((d) => d.value > 0),
    [
      metrics.driverAppsApproved,
      metrics.driverAppsPending,
      metrics.driverAppsRejected,
    ],
  );

  const lastUpdatedStr = useMemo(() => {
    const d = new Date(dataset.fetchedAtMs);
    return d.toLocaleTimeString("es-BO", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  }, [dataset.fetchedAtMs]);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 22,
        paddingBottom: 48,
      }}
    >
      {/* Top Bar */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 14,
          background: "linear-gradient(135deg, #043c40 0%, #095256 100%)",
          color: "#ffffff",
          borderRadius: 20,
          padding: "22px 26px",
          boxShadow: "0 10px 30px rgba(4, 60, 64, 0.18)",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <button
            type="button"
            onClick={onBack}
            style={{
              alignSelf: "flex-start",
              background: "rgba(255,255,255,0.12)",
              color: "#b4fcc7",
              border: "1px solid rgba(180, 252, 199, 0.35)",
              borderRadius: 999,
              padding: "5px 13px",
              fontSize: 12.5,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            ← Volver a servicios
          </button>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginTop: 4,
            }}
          >
            <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>
              Métricas · Servicio de Conductor
            </h1>
            <span
              style={{
                background: "#07e580",
                color: "#043c40",
                fontSize: 11.5,
                fontWeight: 800,
                padding: "3px 10px",
                borderRadius: 999,
              }}
            >
              Firestore en vivo
            </span>
          </div>
          <p
            style={{ fontSize: 13, color: "rgba(255,255,255,0.8)", margin: 0 }}
          >
            Solicitudes, estados, tickets, propuestas, usuarios y conectividad
            de conductores · Actualizado a las {lastUpdatedStr}
          </p>
        </div>

        {/* Filters */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 10,
          }}
        >
          <div
            style={{
              display: "flex",
              background: "rgba(0,0,0,0.25)",
              borderRadius: 12,
              padding: 4,
              gap: 4,
            }}
          >
            {DATE_RANGE_OPTIONS.map((opt) => {
              const active = dateRange === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setDateRange(opt.value)}
                  style={{
                    padding: "7px 12px",
                    borderRadius: 9,
                    border: "none",
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: "pointer",
                    background: active ? "#07e580" : "transparent",
                    color: active ? "#043c40" : "#e2e8f0",
                    transition: "all 120ms ease",
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            aria-label="Filtrar por ciudad"
            style={{
              background: "#ffffff",
              color: "#0e1724",
              borderRadius: 10,
              border: "none",
              padding: "9px 12px",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <option value="all">Todas las ciudades</option>
            {dataset.availableLocations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            style={{
              background: "#07e580",
              color: "#043c40",
              border: "none",
              borderRadius: 10,
              padding: "9px 15px",
              fontSize: 13,
              fontWeight: 800,
              cursor: loading ? "wait" : "pointer",
            }}
          >
            {loading ? "Actualizando..." : "↻ Actualizar"}
          </button>
        </div>
      </div>

      {/* Section 1: Main KPI Grid (8 cards) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
          gap: 14,
        }}
      >
        <KpiCard
          highlight
          title="Solicitudes de Conductor"
          value={metrics.totalRequests.toLocaleString("es-BO")}
          badge={`${metrics.quickAssignRate.toFixed(0)}% auto-asig.`}
          subtitle={`${metrics.immediateRequests} inmediatas · ${metrics.scheduledRequests} programadas · ${metrics.uniqueRequestersInRange} clientes únicos`}
        />
        <KpiCard
          title="Servicios Finalizados (Tickets)"
          value={metrics.statusFinished.toLocaleString("es-BO")}
          badge={`${metrics.completionRate.toFixed(1)}% conv.`}
          accent="#07e580"
          subtitle={`${metrics.totalAcceptedEver} aceptados (${metrics.acceptanceRate.toFixed(1)}%) · ${metrics.totalCanceled} cancelados`}
        />
        <KpiCard
          title="Ticket Promedio"
          value={formatBs(metrics.avgTicketBs)}
          badge={`${metrics.ticketCount} tickets`}
          accent="#0ea5e9"
          subtitle={`Mediana: ${formatBs(metrics.medianTicketBs)} · Rango: ${formatBs(metrics.minTicketBs)} – ${formatBs(metrics.maxTicketBs)}`}
        />
        <KpiCard
          title="Volumen Total (GMV)"
          value={formatBs(metrics.totalRevenueBs)}
          badge={`Com. est. ${formatBs(metrics.estimatedCommissionBs)}`}
          accent="#6366f1"
          subtitle={`Precio promedio pedido: ${formatBs(metrics.avgRequestedPriceBs)} · Propuesta prom.: ${formatBs(metrics.avgProposalPriceBs)}`}
        />
        <KpiCard
          title="Usuarios Registrados"
          value={metrics.totalUsers.toLocaleString("es-BO")}
          badge={`+${metrics.newUsersInRange} en rango`}
          accent="#10b981"
          subtitle={`${metrics.approvedDriversTotal} conductores aprobados · ${metrics.activeDriversNotDisabled} habilitados`}
        />
        <KpiCard
          title="Usuarios que Entraron a la App"
          value={metrics.usersEnteredAppFcm.toLocaleString("es-BO")}
          badge={`${metrics.appEntryRate}% con FCM`}
          accent="#f59e0b"
          subtitle={`${metrics.uniqueUsersAcceptedTerms.toLocaleString("es-BO")} aceptaron términos (${metrics.termsAcceptancesTotal} eventos) · ${metrics.usersNotificationsEnabled} notif. ON`}
        />
        <KpiCard
          title="Conductores Conectados"
          value={`${metrics.driversOnlineNow5m} ahora`}
          badge={`${metrics.driversEverConnectedGps} con GPS`}
          accent="#22c55e"
          subtitle={`<30m: ${metrics.driversConnectedRecent30m} · 24h: ${metrics.driversConnected24h} · 7d: ${metrics.driversConnected7d} · ${metrics.driverPushTokensSubscribed} tokens push`}
        />
        <KpiCard
          title="Postulaciones a Conductor"
          value={metrics.driverAppsTotal.toLocaleString("es-BO")}
          badge={`${metrics.driverAppsPending} pendientes`}
          accent="#9540ff"
          subtitle={`${metrics.driverAppsApproved} aprobadas (${metrics.driverAppsApprovalRate}%) · ${metrics.driverAppsRejected} rechazadas`}
        />
      </div>

      {/* Section 2: Requests Timeline + Status Donut */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))",
          gap: 18,
        }}
      >
        <ChartCard
          title="Evolución de Solicitudes y Finalizaciones"
          subtitle="Solicitudes creadas, aceptadas, finalizadas y canceladas en el tiempo"
        >
          {metrics.serviceTimeline.length === 0 ? (
            <div style={{ padding: 40, textAlign: "center", color: "#94a3b8" }}>
              Sin solicitudes en el periodo seleccionado.
            </div>
          ) : (
            <div style={{ width: "100%", height: 300 }}>
              <ResponsiveContainer>
                <AreaChart data={metrics.serviceTimeline}>
                  <defs>
                    <linearGradient id="gradTotal" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor="#043c40"
                        stopOpacity={0.28}
                      />
                      <stop
                        offset="95%"
                        stopColor="#043c40"
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                    <linearGradient id="gradFin" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor="#07e580"
                        stopOpacity={0.45}
                      />
                      <stop
                        offset="95%"
                        stopColor="#07e580"
                        stopOpacity={0.04}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: "#64748b" }}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: "#64748b" }}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #e2e8f0",
                      fontSize: 12.5,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12.5 }} />
                  <Area
                    type="monotone"
                    dataKey="total"
                    name="Solicitudes"
                    stroke="#043c40"
                    strokeWidth={2.5}
                    fill="url(#gradTotal)"
                  />
                  <Area
                    type="monotone"
                    dataKey="accepted"
                    name="Aceptadas"
                    stroke="#6366f1"
                    strokeWidth={2}
                    fill="none"
                  />
                  <Area
                    type="monotone"
                    dataKey="finished"
                    name="Finalizadas"
                    stroke="#07e580"
                    strokeWidth={2.5}
                    fill="url(#gradFin)"
                  />
                  <Area
                    type="monotone"
                    dataKey="canceled"
                    name="Canceladas"
                    stroke="#ef4444"
                    strokeWidth={1.8}
                    strokeDasharray="4 4"
                    fill="none"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="Servicios en Todos los Estados"
          subtitle="Desglose completo de driver-services incluyendo origen de cancelaciones"
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(180px, 220px) 1fr",
              gap: 16,
              alignItems: "center",
            }}
          >
            <div style={{ width: "100%", height: 260 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={nonZeroStatuses}
                    dataKey="count"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={92}
                    paddingAngle={2}
                  >
                    {nonZeroStatuses.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: unknown) => [
                      `${Number(val)} servicios`,
                      "Cantidad",
                    ]}
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #e2e8f0",
                      fontSize: 12.5,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
              {metrics.statusBreakdown.map((item) => {
                const pct =
                  metrics.totalRequests > 0
                    ? ((item.count / metrics.totalRequests) * 100).toFixed(1)
                    : "0.0";
                return (
                  <div
                    key={item.key}
                    style={{ display: "flex", flexDirection: "column", gap: 3 }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 12.5,
                      }}
                    >
                      <span
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 7,
                          fontWeight: 600,
                          color: "#1e293b",
                        }}
                      >
                        <span
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: "50%",
                            background: item.color,
                            display: "inline-block",
                          }}
                        />
                        {item.label}
                      </span>
                      <span style={{ fontWeight: 700, color: "#0f172a" }}>
                        {item.count}{" "}
                        <span style={{ color: "#64748b", fontWeight: 500 }}>
                          ({pct}%)
                        </span>
                      </span>
                    </div>
                    <div
                      style={{
                        width: "100%",
                        height: 6,
                        borderRadius: 99,
                        background: "#f1f5f9",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: "100%",
                          background: item.color,
                          borderRadius: 99,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </ChartCard>
      </div>

      {/* Section 3: Tickets, Revenue & Proposals */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))",
          gap: 18,
        }}
      >
        <ChartCard
          title="Tickets Finalizados vs Ticket Promedio (Bs.)"
          subtitle="Cantidad de viajes completados (barras) y valor promedio por ticket (línea)"
        >
          {metrics.serviceTimeline.length === 0 ? (
            <div style={{ padding: 40, textAlign: "center", color: "#94a3b8" }}>
              Sin tickets finalizados en este periodo.
            </div>
          ) : (
            <div style={{ width: "100%", height: 290 }}>
              <ResponsiveContainer>
                <ComposedChart data={metrics.serviceTimeline}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: "#64748b" }}
                  />
                  <YAxis
                    yAxisId="left"
                    tick={{ fontSize: 12, fill: "#64748b" }}
                    allowDecimals={false}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fontSize: 12, fill: "#0ea5e9" }}
                    unit=" Bs"
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #e2e8f0",
                      fontSize: 12.5,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12.5 }} />
                  <Bar
                    yAxisId="left"
                    dataKey="finished"
                    name="Cantidad de tickets"
                    fill="#043c40"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="avgTicket"
                    name="Ticket promedio (Bs.)"
                    stroke="#07e580"
                    strokeWidth={3}
                    dot={{ r: 4, fill: "#043c40" }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="Distribución de Precios de Tickets y Propuestas"
          subtitle={`Total propuestas: ${metrics.totalProposals} · ${metrics.uniqueProposingDrivers} conductores ofertando · Prom. ${metrics.avgProposalsPerRequest} prop/sol · Llegada est. ${metrics.avgArrivalMinutes} min`}
        >
          <div style={{ width: "100%", height: 215 }}>
            <ResponsiveContainer>
              <BarChart data={metrics.priceDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="range"
                  tick={{ fontSize: 12, fill: "#64748b" }}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  allowDecimals={false}
                />
                <Tooltip
                  formatter={(v: unknown) => [
                    `${Number(v)} tickets`,
                    "Cantidad",
                  ]}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #e2e8f0",
                    fontSize: 12.5,
                  }}
                />
                <Bar
                  dataKey="count"
                  name="Tickets por rango"
                  fill="#0ea5e9"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={48}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 10,
              marginTop: 12,
              paddingTop: 12,
              borderTop: "1px solid #f1f5f9",
            }}
          >
            <div
              style={{
                background: "#f8fafc",
                padding: "10px 12px",
                borderRadius: 10,
              }}
            >
              <div style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>
                PROM. SOLICITADO
              </div>
              <div style={{ fontSize: 17, fontWeight: 800, color: "#0e1724" }}>
                {formatBs(metrics.avgRequestedPriceBs)}
              </div>
            </div>
            <div
              style={{
                background: "#f8fafc",
                padding: "10px 12px",
                borderRadius: 10,
              }}
            >
              <div style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>
                PROM. PROPUESTAS
              </div>
              <div style={{ fontSize: 17, fontWeight: 800, color: "#6366f1" }}>
                {formatBs(metrics.avgProposalPriceBs)}
              </div>
            </div>
            <div
              style={{
                background: "#f0fdf4",
                padding: "10px 12px",
                borderRadius: 10,
              }}
            >
              <div style={{ fontSize: 11, color: "#047857", fontWeight: 700 }}>
                TICKET FINAL PROM.
              </div>
              <div style={{ fontSize: 17, fontWeight: 800, color: "#043c40" }}>
                {formatBs(metrics.avgTicketBs)}
              </div>
            </div>
          </div>
        </ChartCard>
      </div>

      {/* Section 4: Driver Connectivity Funnel + Users Growth */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))",
          gap: 18,
        }}
      >
        <ChartCard
          title="Embudo de Conectividad de Conductores"
          subtitle="Desde conductores aprobados hasta los conectados recientemente o en línea ahora (lastKnownLocation)"
        >
          <div style={{ width: "100%", height: 290 }}>
            <ResponsiveContainer>
              <BarChart
                data={metrics.connectivityFunnel}
                layout="vertical"
                margin={{ left: 16, right: 24 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  type="number"
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  allowDecimals={false}
                />
                <YAxis
                  type="category"
                  dataKey="stage"
                  width={120}
                  tick={{ fontSize: 12, fill: "#1e293b", fontWeight: 600 }}
                />
                <Tooltip
                  formatter={(v: unknown) => [
                    `${Number(v)} conductores`,
                    "Total",
                  ]}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #e2e8f0",
                    fontSize: 12.5,
                  }}
                />
                <Bar dataKey="count" radius={[0, 8, 8, 0]} maxBarSize={24}>
                  {metrics.connectivityFunnel.map((entry) => (
                    <Cell key={entry.stage} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Usuarios Registrados vs Ingresos a la App"
          subtitle="Registros nuevos (users.createdAt) y aceptaciones de términos al abrir la app (termsAcceptances)"
        >
          {metrics.userGrowthTimeline.length === 0 ? (
            <div style={{ padding: 40, textAlign: "center", color: "#94a3b8" }}>
              Sin registros en el periodo seleccionado.
            </div>
          ) : (
            <div style={{ width: "100%", height: 290 }}>
              <ResponsiveContainer>
                <AreaChart data={metrics.userGrowthTimeline}>
                  <defs>
                    <linearGradient id="gradUsers" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor="#6366f1"
                        stopOpacity={0.35}
                      />
                      <stop
                        offset="95%"
                        stopColor="#6366f1"
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                    <linearGradient
                      id="gradEntries"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#07e580"
                        stopOpacity={0.35}
                      />
                      <stop
                        offset="95%"
                        stopColor="#07e580"
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: "#64748b" }}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: "#64748b" }}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #e2e8f0",
                      fontSize: 12.5,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12.5 }} />
                  <Area
                    type="monotone"
                    dataKey="newUsers"
                    name="Usuarios registrados"
                    stroke="#6366f1"
                    strokeWidth={2.5}
                    fill="url(#gradUsers)"
                  />
                  <Area
                    type="monotone"
                    dataKey="appEntries"
                    name="Ingresos / términos app"
                    stroke="#07e580"
                    strokeWidth={2.5}
                    fill="url(#gradEntries)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>
      </div>

      {/* Section 5: Driver Applications + City Comparison */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))",
          gap: 18,
        }}
      >
        <ChartCard
          title="Solicitudes para ser Conductor (driver-requests)"
          subtitle={`${metrics.driverAppsTotal} postulaciones totales · Tasa de aprobación sobre revisadas: ${metrics.driverAppsApprovalRate}%`}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(170px, 210px) 1fr",
              gap: 16,
              alignItems: "center",
            }}
          >
            <div style={{ width: "100%", height: 230 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={driverAppsPie}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={84}
                    paddingAngle={3}
                  >
                    {driverAppsPie.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #e2e8f0",
                      fontSize: 12.5,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {[
                {
                  label: "Aprobadas",
                  value: metrics.driverAppsApproved,
                  color: "#07e580",
                  bg: "#f0fdf4",
                },
                {
                  label: "Pendientes de revisión",
                  value: metrics.driverAppsPending,
                  color: "#f59e0b",
                  bg: "#fffbeb",
                },
                {
                  label: "Rechazadas",
                  value: metrics.driverAppsRejected,
                  color: "#ef4444",
                  bg: "#fef2f2",
                },
              ].map((row) => (
                <div
                  key={row.label}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "11px 14px",
                    borderRadius: 12,
                    background: row.bg,
                    borderLeft: `4px solid ${row.color}`,
                  }}
                >
                  <span
                    style={{ fontSize: 13, fontWeight: 700, color: "#1e293b" }}
                  >
                    {row.label}
                  </span>
                  <span
                    style={{ fontSize: 18, fontWeight: 800, color: "#0e1724" }}
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </ChartCard>

        <ChartCard
          title="Rendimiento por Ciudad"
          subtitle="Comparativa de solicitudes, servicios finalizados y postulaciones por departamento"
        >
          <div style={{ width: "100%", height: 250 }}>
            <ResponsiveContainer>
              <BarChart data={metrics.cityBreakdown.slice(0, 7)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="city"
                  tick={{ fontSize: 11.5, fill: "#64748b" }}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: "#64748b" }}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #e2e8f0",
                    fontSize: 12.5,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="requests"
                  name="Solicitudes"
                  fill="#043c40"
                  radius={[5, 5, 0, 0]}
                />
                <Bar
                  dataKey="finished"
                  name="Finalizados"
                  fill="#07e580"
                  radius={[5, 5, 0, 0]}
                />
                <Bar
                  dataKey="driverApplications"
                  name="Postulaciones"
                  fill="#9540ff"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Section 6: Recently Connected Drivers Table */}
      <ChartCard
        title="Últimos Conductores Conectados en la App"
        subtitle={`Mostrando los ${metrics.recentConnectedDrivers.length} conductores con actividad GPS más reciente (${metrics.driversEverConnectedGps} reportaron ubicación alguna vez)`}
      >
        {metrics.recentConnectedDrivers.length === 0 ? (
          <div
            style={{
              padding: 28,
              textAlign: "center",
              color: "#94a3b8",
              fontSize: 13.5,
            }}
          >
            No hay conductores con registro de ubicación reciente para este
            filtro.
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 13,
              }}
            >
              <thead>
                <tr
                  style={{
                    textAlign: "left",
                    borderBottom: "2px solid #f1f5f9",
                    color: "#64748b",
                    fontSize: 11.5,
                    textTransform: "uppercase",
                  }}
                >
                  <th style={{ padding: "10px 12px" }}>Conductor</th>
                  <th style={{ padding: "10px 12px" }}>Ciudad</th>
                  <th style={{ padding: "10px 12px" }}>Estado</th>
                  <th style={{ padding: "10px 12px" }}>Última conexión</th>
                  <th style={{ padding: "10px 12px" }}>Push / Horario</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>
                    Propuestas
                  </th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>
                    Viajes fin.
                  </th>
                </tr>
              </thead>
              <tbody>
                {metrics.recentConnectedDrivers.map((row) => {
                  const badge = DRIVER_STATUS_BADGE[row.status];
                  return (
                    <tr
                      key={row.id}
                      style={{ borderBottom: "1px solid #f1f5f9" }}
                    >
                      <td
                        style={{
                          padding: "11px 12px",
                          fontWeight: 700,
                          color: "#0e1724",
                        }}
                      >
                        <div>{row.fullName}</div>
                        <div
                          style={{
                            fontSize: 11.5,
                            fontWeight: 500,
                            color: "#64748b",
                          }}
                        >
                          {row.phone}
                        </div>
                      </td>
                      <td style={{ padding: "11px 12px", color: "#334155" }}>
                        {row.location}
                      </td>
                      <td style={{ padding: "11px 12px" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            padding: "4px 10px",
                            borderRadius: 999,
                            background: badge.bg,
                            color: badge.color,
                            fontSize: 12,
                            fontWeight: 700,
                          }}
                        >
                          <span
                            style={{
                              width: 7,
                              height: 7,
                              borderRadius: "50%",
                              background: badge.dot,
                            }}
                          />
                          {badge.label}
                        </span>
                      </td>
                      <td
                        style={{
                          padding: "11px 12px",
                          color: "#475569",
                          fontWeight: 500,
                        }}
                      >
                        {formatTimeAgo(row.lastSeenMs, dataset.fetchedAtMs)}
                      </td>
                      <td style={{ padding: "11px 12px", fontSize: 12 }}>
                        <span style={{ marginRight: 8 }}>
                          {row.hasFcm ? "🔔 Push ON" : "🔕 Sin push"}
                        </span>
                        <span style={{ color: "#64748b" }}>
                          {row.hasAvailability ? "· 📅 Horario" : ""}
                        </span>
                      </td>
                      <td
                        style={{
                          padding: "11px 12px",
                          textAlign: "right",
                          fontWeight: 700,
                        }}
                      >
                        {row.proposalsSent}
                      </td>
                      <td
                        style={{
                          padding: "11px 12px",
                          textAlign: "right",
                          fontWeight: 800,
                          color: "#047857",
                        }}
                      >
                        {row.completedTrips}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </ChartCard>

      {/* Methodology Note */}
      <div
        style={{
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          borderRadius: 14,
          padding: "14px 18px",
          fontSize: 12.5,
          color: "#475569",
          lineHeight: 1.55,
        }}
      >
        <strong style={{ color: "#0e1724" }}>
          Fuentes directas de Firestore:
        </strong>{" "}
        <code>driver-services</code> (solicitudes, estados y tickets),{" "}
        <code>proposals-driver</code> (propuestas y tiempos de llegada),{" "}
        <code>driver-requests</code> (postulaciones a conductor),{" "}
        <code>users</code> (registros, <code>fcmTokens</code> para ingresos a la
        app y <code>lastKnownLocation.updatedAt</code> para conductores
        conectados), <code>termsAcceptances</code> (ingresos con firma de
        términos) y <code>notifications</code> (tokens suscritos a alertas de
        conductor).
        {dataset.excludedServicesCount > 0 && (
          <div style={{ marginTop: 6, color: "#043c40", fontWeight: 600 }}>
            Filtro de limpieza activo: se excluyeron automáticamente{" "}
            {dataset.excludedServicesCount} solicitudes de prueba/dev (
            {dataset.excludedByTestEmailCount} de cuentas de prueba y{" "}
            {dataset.excludedByDevTagCount} marcadas como <code>dev</code>) junto
            con sus propuestas asociadas.
          </div>
        )}
      </div>
    </div>
  );
};

export default DriverMetricsDashboard;

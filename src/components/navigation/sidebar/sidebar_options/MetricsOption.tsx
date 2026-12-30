import ChartBar from "@/icons/ChartBar";
import Link from "next/link";

const MetricsOption = ({ pathname }: { pathname: string }) => {
  const route = "/admin/metrics";

  return (
    <Link
      href={route}
      className={`sidebar-option ${pathname.startsWith(route) && "selected"}`}
    >
      <ChartBar />
      <span>Métricas</span>
    </Link>
  );
};

export default MetricsOption;

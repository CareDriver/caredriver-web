import MetricsHubView from "@/components/app_modules/metrics/views/MetricsHubView";
import GuardOfPage from "@/components/guards/views/page_guards/base/GuardOfPage";
import { UserRole } from "@/interfaces/UserInterface";
import WrapperWithSideBar from "@/layouts/WrapperWithSideBar";
import { NAME_BUSINESS } from "@/models/Business";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: `${NAME_BUSINESS} | Métricas`,
  description:
    "Panel de métricas y analítica en vivo desde Firestore para administradores de CareDriver.",
};

const AdminMetricsPage = () => {
  return (
    <GuardOfPage roles={[UserRole.Admin, UserRole.SupportTwo]}>
      <WrapperWithSideBar>
        <div className="page-content">
          <MetricsHubView />
        </div>
      </WrapperWithSideBar>
    </GuardOfPage>
  );
};

export default AdminMetricsPage;

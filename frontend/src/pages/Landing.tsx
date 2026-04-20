import { useNavigate } from "react-router-dom";
import { BackgroundPaths } from "@/components/ui/background-paths";

export function Landing() {
  const navigate = useNavigate();

  return (
    <BackgroundPaths
      title="Omni AI"
      onDiscover={() => {
        navigate("/chat");
      }}
    />
  );
}

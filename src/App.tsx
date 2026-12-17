import { Home } from "./pages/Home";
import { DataProvider } from "./lib/store";

export default function App() {
  return (
    <DataProvider>
      <Home />
    </DataProvider>
  );
}

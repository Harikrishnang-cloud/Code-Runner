import EditorPage from "./pages/EditorPage";
import ErrorBoundary from "./components/ErrorBoundary/ErrorBoundary";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

function App() {
  return (
    <ErrorBoundary>
      <EditorPage />
      <ToastContainer position="bottom-right" autoClose={8000} hideProgressBar={false} pauseOnHover />
    </ErrorBoundary>
  );
}

export default App;

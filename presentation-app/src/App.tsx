import Nav from "./components/Nav";
import Hero from "./components/Hero";
import Objectives from "./components/Objectives";
import Pipeline from "./components/Pipeline";
import Lameness from "./components/Lameness";
import { Models, Deployment } from "./components/Deployment";
import Dashboard from "./components/Dashboard";
import Roadmap from "./components/Roadmap";
import Closing from "./components/Closing";

function App() {
  return (
    <div className="deck-grain bg-ink text-white min-h-screen antialiased selection:bg-brand selection:text-white">
      <Nav />
      <main>
        <Hero />
        <Objectives />
        <Pipeline />
        <Lameness />
        <Models />
        <Dashboard />
        <Roadmap />
        <Deployment />
        <Closing />
      </main>
    </div>
  );
}

export default App;


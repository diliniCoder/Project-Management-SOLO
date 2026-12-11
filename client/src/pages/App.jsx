import { Routes, Route, useLocation } from "react-router-dom";
import { SignedIn, SignedOut, SignIn } from "@clerk/clerk-react";
import Layout from "./Layout";
import { Toaster } from "react-hot-toast";
import Dashboard from "./Dashboard";
import Projects from "./Projects";
import Team from "./Team";
import ProjectDetails from "./ProjectDetails";
import TaskDetails from "./TaskDetails";
import Landing from "./Landing";

// Signed out: "/" shows the welcome page; any other link (e.g. a shared /projects link) shows the sign-in form.
const SignedOutView = () => {
    const { pathname } = useLocation();
    if (pathname === "/") return <Landing />;
    return (
        <div className="flex justify-center items-center h-screen bg-white dark:bg-zinc-950">
            <SignIn />
        </div>
    );
};

const AppShell = () => (
    <>
        <SignedOut>
            <SignedOutView />
        </SignedOut>
        <SignedIn>
            <Layout />
        </SignedIn>
    </>
);

const App = () => {
    return (
        <>
            <Toaster />
            <Routes>
                <Route path="/" element={<AppShell />}>
                    <Route index element={<Dashboard />} />
                    <Route path="team" element={<Team />} />
                    <Route path="projects" element={<Projects />} />
                    <Route path="projectsDetail" element={<ProjectDetails />} />
                    <Route path="taskDetails" element={<TaskDetails />} />
                </Route>
            </Routes>
        </>
    );
};

export default App;

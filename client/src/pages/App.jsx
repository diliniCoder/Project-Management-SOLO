import { Routes, Route } from "react-router-dom";
import Layout from "./Layout";
import { Toaster } from "react-hot-toast";
import Dashboard from "./Dashboard";
import Projects from "./Projects";
import Team from "./Team";
import ProjectDetails from "./ProjectDetails";
import TaskDetails from "./TaskDetails";

const App = () => {
    return (
        <>
            <Toaster />
            <Routes>
                <Route path="/" element={<Layout />}>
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

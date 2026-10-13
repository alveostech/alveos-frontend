import { redirect } from "next/navigation"

// No landing page: signed-in visitors are sent to the dashboard by `proxy.ts`, everyone else logs in.
const Home = () => redirect("/login")

export default Home

import client from "@/sdk/client";

export default async function Home() {
  const { data: users } = await client.users.listUsers({})

  return (
    <div className="flex flex-col flex-1 items-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex flex-1 w-full max-w-3xl flex-col gap-8 py-32 px-16 bg-white dark:bg-black">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
            Welcome to Alveos
          </h1>
          <p className="text-lg text-zinc-600 dark:text-zinc-400">
            Users from the API
          </p>
        </div>

        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-black/[.08] dark:border-white/[.145]">
              <th className="py-2 pr-4 font-medium text-zinc-600 dark:text-zinc-400">ID</th>
              <th className="py-2 pr-4 font-medium text-zinc-600 dark:text-zinc-400">Name</th>
              <th className="py-2 pr-4 font-medium text-zinc-600 dark:text-zinc-400">Email</th>
              <th className="py-2 pr-4 font-medium text-zinc-600 dark:text-zinc-400">Created</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b border-black/[.04] dark:border-white/[.08]">
                <td className="py-2 pr-4 text-black dark:text-zinc-50">{user.id}</td>
                <td className="py-2 pr-4 text-black dark:text-zinc-50">{user.name}</td>
                <td className="py-2 pr-4 text-black dark:text-zinc-50">{user.email}</td>
                <td className="py-2 pr-4 text-black dark:text-zinc-50">
                  {new Date(user.creationTimestamp).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </main>
    </div>
  );
}

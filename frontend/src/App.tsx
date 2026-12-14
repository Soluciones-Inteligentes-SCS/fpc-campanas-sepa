import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { RouterProvider } from "react-router-dom"
import { Toaster } from "sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { router } from "@/router"

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delay={200}>
        <RouterProvider router={router} />
        <Toaster
          position="bottom-center"
          toastOptions={{ className: "font-ds rounded-[14px]" }}
        />
      </TooltipProvider>
    </QueryClientProvider>
  )
}

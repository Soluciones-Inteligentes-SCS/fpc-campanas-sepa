import { useEffect, useRef, useState } from "react"
import { Navigate, useNavigate, useSearchParams } from "react-router-dom"
import { useQueryClient } from "@tanstack/react-query"
import { Eye, EyeOff } from "lucide-react"
import { auth } from "@/api/endpoints"
import { ApiError } from "@/api/client"
import type { Sesion } from "@/api/types"
import { Button } from "@/components/ds/button"
import { Field, TextInput } from "@/components/ds/form"
import { InlineAlert } from "@/components/ds/inline-alert"
import { useSesion } from "@/hooks/use-sesion"
import { inicioDe } from "@/lib/domain"

type Paso =
  | { id: "credenciales" }
  | { id: "codigo"; challengeId: string; correo: string; demo?: string }
  | { id: "olvido" }
  | { id: "restablecer"; challengeId: string; correo: string; demo?: string }
  | { id: "activar"; setup: string }

const mensaje = (e: unknown) =>
  e instanceof Error ? e.message : "No se pudo completar. Inténtalo de nuevo."

/** P-21 · Ingresar: usuario y contraseña, luego el código que llega al correo. */
export default function LoginPage() {
  const [params] = useSearchParams()
  const { data: sesion } = useSesion()
  const setup = params.get("setup")
  const [paso, setPaso] = useState<Paso>(
    setup ? { id: "activar", setup } : { id: "credenciales" },
  )
  const qc = useQueryClient()
  const navigate = useNavigate()

  const soloApp = sesion?.rol === "Promotor" && paso.id !== "activar"
  if (sesion && !soloApp && paso.id !== "activar")
    return (
      <Navigate to={params.get("volver") || inicioDe(sesion.rol)} replace />
    )

  function entrar(u: Sesion) {
    setPaso({ id: "credenciales" })
    qc.setQueryData(["sesion"], u)
    const volver = u.rol === "Promotor" ? null : params.get("volver")
    navigate(volver || inicioDe(u.rol), { replace: true })
  }

  return (
    <div className="flex min-h-dvh items-start justify-center px-4 pt-[12vh] pb-10">
      <div className="w-full max-w-[400px]">
        <img
          src="/logo-fpc.png"
          alt="Fundación Peruana de Cáncer"
          className="mx-auto mb-8 h-12 w-auto"
          width={157}
          height={48}
        />
        <div className="rounded-[24px] border border-zinc-200 bg-white p-6 sm:p-7">
          {soloApp ? (
            <AccesoMovil />
          ) : (
            <>
              {paso.id === "credenciales" && (
                <Credenciales
                  onCodigo={(p) => setPaso(p)}
                  onEntrar={entrar}
                  onOlvido={() => setPaso({ id: "olvido" })}
                />
              )}
              {paso.id === "codigo" && (
                <Codigo
                  paso={paso}
                  onEntrar={entrar}
                  onVolver={() => setPaso({ id: "credenciales" })}
                />
              )}
              {paso.id === "olvido" && (
                <Olvido
                  onCodigo={(p) => setPaso(p)}
                  onVolver={() => setPaso({ id: "credenciales" })}
                />
              )}
              {paso.id === "restablecer" && (
                <Restablecer
                  paso={paso}
                  onListo={() => setPaso({ id: "credenciales" })}
                />
              )}
              {paso.id === "activar" && (
                <Activar setup={paso.setup} onEntrar={entrar} />
              )}
            </>
          )}
        </div>
        <p className="mt-6 text-center text-[13px] text-zinc-500">
          Portal de campañas preventivas y derivación a SEPA
        </p>
      </div>
    </div>
  )
}

function AccesoMovil() {
  const qc = useQueryClient()
  const [saliendo, setSaliendo] = useState(false)
  const [error, setError] = useState("")

  async function cambiarCuenta() {
    setSaliendo(true)
    try {
      await auth.salir()
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== "sesion" })
      qc.setQueryData(["sesion"], null)
    } catch (e) {
      setError(mensaje(e))
      setSaliendo(false)
    }
  }

  return (
    <>
      <Titulo sub="Tu cuenta de promotor se usa en la app Campañas FPC para Android. Para entrar al portal web, usa una cuenta de coordinación, jefatura o administración.">
        Usa la app de Campañas FPC
      </Titulo>
      {error && (
        <p role="alert" className="mb-3 text-sm text-red-700">
          {error}
        </p>
      )}
      <Button
        variant="dark"
        size="md"
        className="w-full"
        disabled={saliendo}
        onClick={cambiarCuenta}
      >
        {saliendo ? "Cerrando sesión…" : "Cambiar de cuenta"}
      </Button>
    </>
  )
}

function Titulo({
  children,
  sub,
}: {
  children: React.ReactNode
  sub?: React.ReactNode
}) {
  return (
    <div className="mb-5">
      <h1 className="text-lg leading-snug font-semibold text-zinc-900">
        {children}
      </h1>
      {sub && (
        <p className="mt-1 text-[13px] leading-relaxed text-zinc-500">{sub}</p>
      )}
    </div>
  )
}

function Clave({
  id,
  value,
  onChange,
  autoComplete,
}: {
  id: string
  value: string
  onChange: (v: string) => void
  autoComplete: string
}) {
  const [ver, setVer] = useState(false)
  return (
    <div className="relative">
      <TextInput
        id={id}
        type={ver ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        className="pr-10"
      />
      <button
        type="button"
        onClick={() => setVer(!ver)}
        aria-label={ver ? "Ocultar contraseña" : "Mostrar contraseña"}
        className="absolute top-1/2 right-1 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-zinc-500 hover:text-zinc-900"
      >
        {ver ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  )
}

function Credenciales({
  onCodigo,
  onEntrar,
  onOlvido,
}: {
  onCodigo: (p: Paso) => void
  onEntrar: (u: Sesion) => void
  onOlvido: () => void
}) {
  const [usuario, setUsuario] = useState("")
  const [clave, setClave] = useState("")
  const [faltan, setFaltan] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    if (!usuario.trim() || !clave) return setFaltan(true)
    setEnviando(true)
    setError(null)
    try {
      const r = await auth.login(usuario.trim(), clave)
      if (r.requires2FA)
        onCodigo({
          id: "codigo",
          challengeId: r.challengeId,
          correo: r.maskedEmail,
          demo: r.demoOtpCode,
        })
      else onEntrar(r.user)
    } catch (err) {
      setError(mensaje(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      <Titulo sub="Usa tu usuario o tu correo de la fundación.">
        Ingresar
      </Titulo>
      <Field
        label="Usuario o correo"
        error={
          faltan && !usuario.trim() ? "Escribe tu usuario o correo" : undefined
        }
      >
        {(id) => (
          <TextInput
            id={id}
            value={usuario}
            onChange={(e) => setUsuario(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
          />
        )}
      </Field>
      <Field
        label="Contraseña"
        error={faltan && !clave ? "Escribe tu contraseña" : undefined}
      >
        {(id) => (
          <Clave
            id={id}
            value={clave}
            onChange={setClave}
            autoComplete="current-password"
          />
        )}
      </Field>
      <div aria-live="polite">
        {error && <InlineAlert>{error}</InlineAlert>}
      </div>
      <Button
        type="submit"
        variant="dark"
        size="md"
        className="w-full"
        disabled={enviando}
      >
        {enviando ? "Verificando…" : "Continuar"}
      </Button>
      <button
        type="button"
        onClick={onOlvido}
        className="block w-full text-center text-[13px] font-medium text-zinc-600 underline-offset-4 hover:text-zinc-900 hover:underline"
      >
        Olvidé mi contraseña
      </button>
    </form>
  )
}

function useCuentaAtras(segundos: number) {
  const [n, setN] = useState(segundos)
  useEffect(() => {
    if (n <= 0) return
    const t = setTimeout(() => setN(n - 1), 1000)
    return () => clearTimeout(t)
  }, [n])
  return [n, () => setN(segundos)] as const
}

function CodigoInput({
  value,
  onChange,
}: {
  value: string
  onChange: (v: string) => void
}) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => ref.current?.focus(), [])
  return (
    <TextInput
      ref={ref}
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
      className="h-12 text-center text-xl font-semibold tracking-[0.5em] tabular-nums"
      aria-label="Código de 6 dígitos"
    />
  )
}

function Codigo({
  paso,
  onEntrar,
  onVolver,
}: {
  paso: Extract<Paso, { id: "codigo" }>
  onEntrar: (u: Sesion) => void
  onVolver: () => void
}) {
  const [codigo, setCodigo] = useState(paso.demo ?? "")
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [espera] = useCuentaAtras(60)

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    if (codigo.length !== 6) return setError("El código tiene 6 dígitos.")
    setEnviando(true)
    setError(null)
    try {
      onEntrar(await auth.verificar(paso.challengeId, codigo))
    } catch (err) {
      setError(mensaje(err))
      if (
        err instanceof ApiError &&
        ["OTP_EXPIRED", "OTP_MAX_ATTEMPTS"].includes(err.code ?? "")
      )
        setTimeout(onVolver, 2500)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      <Titulo
        sub={
          <>
            Te enviamos un código de 6 dígitos a{" "}
            <span className="font-medium text-zinc-700">{paso.correo}</span>.
            Vence en 5 minutos.
          </>
        }
      >
        Revisa tu correo
      </Titulo>
      {paso.demo && (
        <InlineAlert tone="neutral">
          Servidor de demostración: el código ya está escrito.
        </InlineAlert>
      )}
      <CodigoInput value={codigo} onChange={setCodigo} />
      <div aria-live="polite">
        {error && <InlineAlert>{error}</InlineAlert>}
      </div>
      <Button
        type="submit"
        variant="dark"
        size="md"
        className="w-full"
        disabled={enviando}
      >
        {enviando ? "Verificando…" : "Ingresar"}
      </Button>
      <p className="text-center text-[13px] text-zinc-500">
        {espera > 0 ? (
          <>
            ¿No llegó? Revisa la carpeta de spam. Podrás pedir otro en {espera}{" "}
            s.
          </>
        ) : (
          <button
            type="button"
            onClick={onVolver}
            className="font-medium text-zinc-700 underline underline-offset-4 hover:text-zinc-900"
          >
            Pedir otro código
          </button>
        )}
      </p>
    </form>
  )
}

function Olvido({
  onCodigo,
  onVolver,
}: {
  onCodigo: (p: Paso) => void
  onVolver: () => void
}) {
  const [correo, setCorreo] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(correo.trim()))
      return setError("Escribe tu correo completo, por ejemplo nombre@fpc.pe.")
    setEnviando(true)
    setError(null)
    try {
      const r = await auth.olvido(correo.trim())
      if (r.challengeId)
        onCodigo({
          id: "restablecer",
          challengeId: r.challengeId,
          correo: r.maskedEmail ?? correo,
          demo: r.demoOtpCode,
        })
      else
        setError(
          "Si el correo está registrado, te llegará un código en unos minutos.",
        )
    } catch (err) {
      setError(mensaje(err))
    } finally {
      setEnviando(false)
    }
  }
  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      <Titulo sub="Te enviaremos un código para crear una contraseña nueva.">
        Recuperar acceso
      </Titulo>
      <Field label="Correo de la fundación">
        {(id) => (
          <TextInput
            id={id}
            type="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            autoComplete="email"
          />
        )}
      </Field>
      <div aria-live="polite">
        {error && <InlineAlert tone="warning">{error}</InlineAlert>}
      </div>
      <Button
        type="submit"
        variant="dark"
        size="md"
        className="w-full"
        disabled={enviando}
      >
        {enviando ? "Enviando…" : "Enviar código"}
      </Button>
      <button
        type="button"
        onClick={onVolver}
        className="block w-full text-center text-[13px] font-medium text-zinc-600 hover:text-zinc-900"
      >
        Volver a Ingresar
      </button>
    </form>
  )
}

const REGLA_CLAVE = "Al menos 8 caracteres, con letras y números."

function Restablecer({
  paso,
  onListo,
}: {
  paso: Extract<Paso, { id: "restablecer" }>
  onListo: () => void
}) {
  const [codigo, setCodigo] = useState(paso.demo ?? "")
  const [clave, setClave] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [hecho, setHecho] = useState(false)
  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      await auth.restablecer(paso.challengeId, codigo, clave)
      setHecho(true)
    } catch (err) {
      setError(mensaje(err))
    }
  }
  if (hecho)
    return (
      <div className="space-y-4">
        <Titulo sub="Ya puedes ingresar con tu contraseña nueva.">
          Contraseña actualizada
        </Titulo>
        <Button variant="dark" size="md" className="w-full" onClick={onListo}>
          Ir a Ingresar
        </Button>
      </div>
    )
  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      <Titulo
        sub={
          <>
            Escribe el código que enviamos a{" "}
            <span className="font-medium text-zinc-700">{paso.correo}</span> y
            tu contraseña nueva.
          </>
        }
      >
        Crea una contraseña nueva
      </Titulo>
      <CodigoInput value={codigo} onChange={setCodigo} />
      <Field label="Contraseña nueva" hint={REGLA_CLAVE}>
        {(id) => (
          <Clave
            id={id}
            value={clave}
            onChange={setClave}
            autoComplete="new-password"
          />
        )}
      </Field>
      <div aria-live="polite">
        {error && <InlineAlert>{error}</InlineAlert>}
      </div>
      <Button type="submit" variant="dark" size="md" className="w-full">
        Guardar contraseña
      </Button>
    </form>
  )
}

function Activar({
  setup,
  onEntrar,
}: {
  setup: string
  onEntrar: (u: Sesion) => void
}) {
  const [info, setInfo] = useState<{ nombre?: string; email?: string } | null>(
    null,
  )
  const [invalido, setInvalido] = useState<string | null>(null)
  const [correo, setCorreo] = useState("")
  const [clave, setClave] = useState("")
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    auth
      .infoActivacion(setup)
      .then((r) => {
        const u =
          (r.user as { nombre?: string; email?: string } | undefined) ?? r
        setInfo(u)
        setCorreo(u.email ?? "")
      })
      .catch((e) => setInvalido(mensaje(e)))
  }, [setup])
  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      const r = await auth.activar(setup, correo.trim(), clave)
      if (r.user) onEntrar(r.user)
      else location.assign("/ingresar")
    } catch (err) {
      setError(mensaje(err))
    }
  }
  if (invalido)
    return (
      <div className="space-y-3">
        <Titulo sub="Pide a la administración un enlace nuevo.">
          El enlace ya no es válido
        </Titulo>
        <InlineAlert tone="warning">{invalido}</InlineAlert>
      </div>
    )
  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      <Titulo
        sub={
          info?.nombre
            ? `Hola, ${info.nombre.split(" ")[0]}. Crea tu contraseña para entrar al portal.`
            : "Crea tu contraseña para entrar al portal."
        }
      >
        Activa tu cuenta
      </Titulo>
      <Field label="Correo">
        {(id) => (
          <TextInput
            id={id}
            type="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            autoComplete="email"
          />
        )}
      </Field>
      <Field label="Contraseña" hint={REGLA_CLAVE}>
        {(id) => (
          <Clave
            id={id}
            value={clave}
            onChange={setClave}
            autoComplete="new-password"
          />
        )}
      </Field>
      <div aria-live="polite">
        {error && <InlineAlert>{error}</InlineAlert>}
      </div>
      <Button type="submit" variant="dark" size="md" className="w-full">
        Activar y entrar
      </Button>
    </form>
  )
}

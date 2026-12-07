// Settings → Agent setup: the harness's row (its default model once ready)
// and its dialog (which Google account and plan Antigravity runs on, and
// signing in or switching accounts).
import { effortLabel, errorText } from "../acp/protocol.js";
import { enterpriseTier, GOOGLE_LOGIN, TITLE } from "../constants.js";
import { onFreeTier } from "../runtime/catalog.js";
import { Button, PreferenceRow, row, SettingsGroup, stack } from "./controls.jsx";
import { AntigravityLogoIcon } from "./icons.jsx";
import { effortsOf, modelChoices, useCatalog, useDefaults } from "./models.jsx";
import { Fragment, h, useState } from "./react.js";
import { Select } from "./select.jsx";
import { services } from "./services.js";

/** This device's default model and thinking for agents that leave theirs
 * blank, with the way back to the dialog. */
export function DefaultControl({ onConfigure }) {
  const catalog = useCatalog();
  const defaults = useDefaults();
  const [error, setError] = useState("");
  const save = (next) =>
    services.runtime.defaults.save({ ...defaults, ...next }).then(
      () => setError(""),
      (reason) => setError(errorText(reason)),
    );
  const models = modelChoices(catalog, defaults, defaults.model, { providerDefaultOnly: true });
  const efforts = effortsOf(catalog, defaults, defaults.model);
  const busy = catalog.loading && !catalog.models.length;
  return (
    <>
      <div style={row}>
        <Select
          label={`${TITLE} default model`}
          value={defaults.model}
          options={models.options}
          valueLabel={models.valueLabel}
          valueTitle={models.valueTitle}
          leading={<AntigravityLogoIcon size={20} />}
          align="end"
          disabled={busy}
          onValueChange={(model) =>
            save({ model, effort: effortsOf(catalog, defaults, model).some((level) => level.id === defaults.effort) ? defaults.effort : "" })
          }
        />
        {efforts.length > 0 && (
          <Select
            label="Default thinking"
            value={defaults.effort}
            options={[{ value: "", label: "Automatic" }, ...efforts.map((level) => ({ value: level.id, label: effortLabel(level.id) }))]}
            valueLabel={defaults.effort ? effortLabel(defaults.effort) : "Automatic"}
            align="end"
            disabled={busy}
            onValueChange={(effort) => save({ effort })}
          />
        )}
        {onConfigure && (
          <Button size="sm" variant="ghost" onClick={onConfigure}>
            Edit configuration
          </Button>
        )}
      </div>
      {error && <span role="alert">{error}</span>}
    </>
  );
}

export function ProviderDialogBody({ onClose }) {
  const catalog = useCatalog();
  const ready = catalog.readiness === "ready";
  const checking = catalog.readiness === "checking";
  const signingIn = Boolean(catalog.signingIn);
  const free = ready && onFreeTier(catalog);
  const signIns = catalog.signIns ?? (catalog.canSignIn ? [{ id: GOOGLE_LOGIN, label: "Sign in with Google" }] : []);
  // Signed in, each sign-in other than the current kind switches to it.
  const current = enterpriseTier(catalog.tier) ? "oauth-business" : GOOGLE_LOGIN;
  const signIn = (method, switching) => void services.runtime.catalog.signIn({ method, switching });
  const line = signingIn
    ? "Finish signing in with Google in your browser…"
    : checking
      ? "Checking Antigravity…"
      : ready
        ? `Signed in${enterpriseTier(catalog.tier) ? " with Gemini Enterprise" : " with Google"}${catalog.tier ? ` · ${catalog.tier.name}` : ""}.`
        : catalog.attentionDescription;
  return (
    <div style={stack("var(--space-6)")}>
      <div style={stack("var(--space-2)")}>
        <p role={catalog.readiness === "attention" && !signingIn ? "alert" : "status"} className="text-body-sm text-primary" style={{ margin: 0 }}>
          <strong>{line}</strong>
        </p>
        {free && !signingIn && (
          <p role="alert" className="text-body-sm text-warning" style={{ margin: 0 }}>
            This account has no plan Antigravity counts, so agents run on its free quota and see fewer models. A work account's
            Workspace plan doesn't count: sign in with Gemini Enterprise if your company gives you a license, or with the
            personal Google account that has your Google AI Pro or Ultra plan.
          </p>
        )}
        {ready && catalog.toolsBlocked && (
          <p role="alert" className="text-body-sm text-warning" style={{ margin: 0 }}>
            Antigravity can't reach Buzz's tools, so agents reply with their final message but can't read channels, react or
            use Buzz's other tools. On Gemini Enterprise, MCP servers are off until an admin turns them on: Google Cloud console
            → Gemini Enterprise → Settings → AI developer tools → MCP servers, allowing a remote server with id buzz.
          </p>
        )}
        {signingIn && catalog.signInUrl && (
          <p className="text-body-sm text-subtle" style={{ margin: 0, overflowWrap: "anywhere" }}>
            If no browser opened, open{" "}
            <a href={catalog.signInUrl} target="_blank" rel="noreferrer">
              Google's sign-in page
            </a>
            .
          </p>
        )}
        {catalog.signInError && !signingIn && (
          <p role="alert" className="text-body-sm text-danger" style={{ margin: 0 }}>
            Couldn't sign in: {catalog.signInError}
          </p>
        )}
        <p className="text-body-sm text-subtle" style={{ margin: 0 }}>
          {TITLE} runs Google's Antigravity CLI with the sign-in on this computer, so your Gemini Enterprise license or Google
          AI Pro or Ultra plan is used, not an API key, with every model it includes. The sign-in is shared with agy in a
          terminal and with the Antigravity app.
        </p>
      </div>
      {ready && (
        <SettingsGroup>
          <PreferenceRow title="Default model" trailing={<DefaultControl />} />
        </SettingsGroup>
      )}
      <div style={{ ...row, justifyContent: "flex-end" }}>
        <Button onClick={onClose}>{ready ? "Done" : "Cancel"}</Button>
        {ready &&
          catalog.canSwitch &&
          signIns.map((item) => (
            <Button
              key={item.id}
              variant={free ? "prominent" : "subtle"}
              loading={signingIn}
              onClick={() => signIn(item.id, true)}
            >
              {item.id === current ? "Switch account" : item.label}
            </Button>
          ))}
        {!ready &&
          signIns.map((item, index) => (
            <Button
              key={item.id}
              variant={index === signIns.length - 1 ? "prominent" : "subtle"}
              loading={signingIn}
              disabled={checking}
              onClick={() => signIn(item.id, false)}
            >
              {item.label}
            </Button>
          ))}
        {!ready && (
          <Button variant={catalog.canSignIn ? "subtle" : "prominent"} loading={checking} disabled={signingIn} onClick={catalog.retry}>
            Check again
          </Button>
        )}
      </div>
    </div>
  );
}

export const providerOf = () => ({
  // Stable until the catalog changes: it is replaced, never changed.
  snapshot: () => services.runtime.catalog.snapshot(),
  // Buzz subscribes when it shows the row: the first read starts there,
  // never inside a snapshot.
  subscribe: (listener) => {
    const unsubscribe = services.runtime.subscribe(listener);
    void services.runtime.catalog.ensure();
    return unsubscribe;
  },
  check: () => services.runtime.catalog.check(),
  DialogBody: ProviderDialogBody,
  DefaultControl,
});

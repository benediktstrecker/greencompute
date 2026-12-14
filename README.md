# GreenCompute veröffentlichen

Die Webseite wird aus einem privaten GitHub-Repository über Cloudflare Pages bereitgestellt. Die Rechenmodelle laufen im Browser. Pages Functions nehmen die beiden Feedbackbögen an. Nur Mitglieder mit D1-Zugriff können die gespeicherten Antworten lesen.

## Vor dem Start

- Mit der FH Erfurt klären, ob sie für Benedikt Strecker an der angegebenen c/o-Adresse auch förmliche Zustellungen annimmt. Die Anschrift auf der Website der FH allein belegt das nicht. Verantwortlichkeit und Datenschutz für das Studienprojekt mit der Betreuung abstimmen. Freigaben für Foto und Namen einholen. Die Angaben stehen in src/Legal.tsx und src/Project.tsx.
- Die Seite geht beim ersten Cloudflare-Deployment online. Erst nach Klärung veröffentlichen. Die Vorgaben lassen sich über VITE_PROVIDER_NAME, VITE_PROVIDER_ADDRESS (Zeilen mit | trennen) und VITE_PROVIDER_EMAIL ersetzen. Die optional verlinkte Challenge erhält ihre vollständige HTTPS-Adresse über VITE_CROWD_URL. Alle VITE-Werte sind öffentlich.
- Microsoft Windows oder macOS mit Node 24 für lokale Tests. Im Projektordner npm ci, dann npm run build. Unter PowerShell bei Bedarf npm.cmd benutzen. npm run dev ist eine lokale Oberfläche ohne Datenbank. Die Modell- und Datenbanktests laufen bei jedem Build.

## 1. GitHub

Mit GitHub Desktop den Ordner GreenCompute als Repository anlegen. Der Ordner mit package.json ist die Wurzel. Änderungen committen und mit „Publish repository“ privat hochladen. Keinen weiteren Unterordner anlegen. Prüfen, dass .github/workflows/marktdaten.yml, functions, public, src und schema.sql im Repository sichtbar sind. Archiv, Einreichungsbilder und Datenbankexporte gehören nicht ins Repository. GitHub Pages bleibt aus.

## 2. Datenbank

Im Cloudflare-Dashboard unter Storage & databases → D1 SQL database eine Datenbank greencompute-feedback anlegen. Beim Anlegen unter Data location → Specify jurisdiction die EU wählen. Die Jurisdiktion ist nachträglich nicht umstellbar. In der D1 Console den Inhalt von schema.sql ausführen, bei Bedarf Anweisungen einzeln. Das Schema kann erneut ausgeführt werden. Es enthält keine Antworten. Zugriff auf das Konto auf das Projektteam beschränken, Zwei-Faktor-Anmeldung aktivieren und den Cloudflare-Auftragsverarbeitungsvertrag prüfen.

## 3. Hosting

Unter Workers & Pages → Create application → Pages → Connect to Git das Repository verknüpfen. Den Produktionsbranch auswählen. Root ist die Repository-Wurzel. Build-Befehl `npm run build`, Output `dist`, Variable `NODE_VERSION` mit Wert `24`. Nicht als reinen Worker oder statischen Drag-and-drop-Upload anlegen. Für den Betrieb genügt die automatisch zugewiesene Adresse https://PROJEKT.pages.dev. Eine eigene Domain unter Custom domains hinzufügen.

Unter Settings → Bindings → Add → D1 die Produktionsdatenbank mit exakt dem Namen `DB` verknüpfen. Keine Produktivdatenbank an Vorschau-Branches binden. Unter Settings → Variables and Secrets einen zufälligen, nur für dieses Projekt verwendeten geheimen Wert von mindestens 32 zufälligen Bytes als `CLEANUP_SECRET` hinterlegen. Beispielsweise im Passwortmanager erzeugen. Danach Production erneut deployen. Keine Zugangsdaten in Code, Git oder VITE-Variablen schreiben.

## 4. Zeitplan und Löschung

Unter GitHub → Settings → Secrets and variables → Actions den identischen Wert als Repository Secret `CLEANUP_SECRET` und die öffentliche HTTPS-Basisadresse ohne abschließenden Schrägstrich als Repository Variable `SITE_URL` setzen. Die URL muss direkt erreichbar sein, ohne Weiterleitung. Keine Vorschau-URL verwenden. Den Workflow „Jahresdaten aktualisieren“ unter Actions einmal manuell starten und beide Jobs prüfen. Der Standardbranch muss dem Workflow Schreibzugriff auf year.json und today.json erlauben.

Der Zeitplan gilt täglich um 05:00 und 17:00 Europe/Berlin einschließlich Sommerzeit. GitHub kann Läufe verzögern oder auslassen. Der Datenjob lädt Tagespreise und das letzte komplette Jahr bis gestern. Er prüft Preis, Erzeugung und Wetter für 16 Orte und liest den letzten vollständigen Tag nochmals ein. Bei unveränderten Werten entfällt der Commit. Bei Datenlücken bleibt die betroffene Datei auf dem letzten vollständigen Stand. Fehler im Actions-Protokoll prüfen und erneut starten. Die Seite kann zwischen den Läufen aktuelle Daten über /api/day und /api/year beziehen.

Der unabhängige Job cleanup ruft /api/cleanup auf. Ab 89 Tagen werden Antworten gelöscht. Ohne SITE_URL wird der Job übersprungen. Vor Freischaltung der Umfrage den Lauf prüfen und Ausfälle überwachen. Spätestens nach 90 Tagen auch Exporte löschen. Bei Ausfall in der D1 Console ausführen:

```sql
DELETE FROM feedback WHERE created_at <= datetime('now','-89 days');
```

## 5. Funktionsprüfung und Auswertung

Die Startseite, /energie, /ki, /impressum und /datenschutz direkt aufrufen. Je Perspektive ein Testfeedback mit Kommentar „Funktionstest“ absenden. Vorgangsnummern notieren. Nur nach erfolgreicher Datenbankantwort erscheint eine Bestätigung. In der D1 Console prüfen:

```sql
SELECT * FROM auswertung;
SELECT id, created_at, perspective, level, stars, barriers, model, comment
FROM feedback ORDER BY created_at DESC LIMIT 100;
SELECT perspective, b.value AS hurdle, COUNT(*) AS n
FROM feedback, json_each(feedback.barriers) b GROUP BY perspective, b.value;
```

Die Spalten scenario und result enthalten zusätzliche JSON-Daten. scenario.modellAktivGewählt unterscheidet den voreingestellten Festpreis von einer aktiven Auswahl. Kommentare und Hürden sind Nutzereingaben. In Tabellenprogrammen als Text importieren. Es gibt keinen öffentlichen Lese-Endpunkt. Einträge für Test oder Widerruf nur anhand der jeweiligen Vorgangsnummer entfernen.

```sql
DELETE FROM feedback WHERE id = 'HIER-DIE-VORGANGSNUMMER';
```

Nach dem Projekt die Erhebung beenden, den aktiven Bestand löschen und die Seite bei Bedarf deaktivieren. D1-Sicherungen können je nach Tarif 7 oder 30 Tage bestehen bleiben.

## Dokumentation

[Cloudflare Git-Integration](https://developers.cloudflare.com/pages/get-started/git-integration/) · [D1 in der EU](https://developers.cloudflare.com/d1/configuration/data-location/) · [Bindings](https://developers.cloudflare.com/pages/functions/bindings/) · [Eigene Domain](https://developers.cloudflare.com/pages/configuration/custom-domains/) · [Zeitplan](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax) · [D1-Sicherungen](https://developers.cloudflare.com/d1/reference/time-travel/)


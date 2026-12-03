**Demo:** https://nikohos.github.io/kotova-vuoropaikkaaja/

# Vuoropaikkaaja – siivousvuorojen minidemo

Selaimessa toimiva demo siivousyrityksen päivittäiseen työnjohtoon. Demo keskittyy yhteen yleiseen ja kalliiseen poikkeukseen: **siivooja sairastuu aamulla, ja hänen kohteensa pitää jakaa nopeasti muille.**

> Kaikki tiedot ovat kuvitteellisia. Demossa ei ole kirjautumista, taustapalvelinta eikä yhteyksiä ulkoisiin järjestelmiin. Viestejä ei lähetetä, vaan niistä syntyy luonnoksia.

## Käynnistys

Vaatii Node.js 18+.

```bash
npm install
npm run dev      # kehityspalvelin, avaa http://localhost:5173
npm test         # yksikkötestit (Vitest)
npm run build    # tuotantoversio kansioon dist/
```

`dist/`-kansion voi julkaista sellaisenaan staattisena sivuna (esim. GitHub Pages tai Netlify).

## Kokeile näin

1. Aino Laakso on sairastunut. Paina Ainon rivillä **Ilmoita poissaolo → Vahvista poissaolo**.
2. Ainon neljä kohdetta siirtyvät riville **Ilman tekijää**.
3. Klikkaa kohdetta. Sivupaneeli näyttää sopivat korvaajat järjestyksessä perusteluineen sekä listan siitä, **miksi muut eivät käy**.
4. Voit myös painaa **Ehdota korvaajat kaikille**, tarkistaa ehdotuksen ja hyväksyä sen.
5. Töölön suursiivoukseen ei löydy ketään. Kohde menee **soittolistalle**, ja asiakkaan kanssa sovittu lopputulos kirjataan (siirretty / peruttu).
6. Alalaidassa näkyvät automaattisesti syntyneet viestiluonnokset siivoojille ja asiakkaille sekä tapahtumaloki.

**Palauta demo alkutilaan** aloittaa alusta.

## Ratkaistu ongelma

Pienessä tiimissä yhden ihmisen poissaolo kaataa koko päivän suunnitelman. Työnjohtajan pitää muutamassa minuutissa selvittää jokaiselle kohteelle, kuka:

- osaa palvelun (esim. ikkunanpesu, suursiivous)
- voi mennä kohteeseen, jossa on lemmikki (allergiat)
- on työvuorossa ja ehtii siirtyä edelliseltä kohteelta ja seuraavalle
- ei ylitä sopimuksensa viikkotunteja

Lisäksi hänen pitää muistaa kulkuasiat (avain toimistolla tai sairastuneella) ja ilmoittaa muutoksista sekä siivoojille että asiakkaille. Demo tekee nämä tarkistukset ja jättää päätöksen työnjohtajalle.

## Tärkeimmät valinnat

- **Ehdotukset perustellaan, hylkäykset näytetään.** Työnjohtaja näkee, miksi joku on paras ehdotus ja miksi muut eivät käy. Ilman tätä ehdotukseen ei voi luottaa.
- **Kovat ehdot erikseen pehmeistä.** Osaaminen, allergia, työvuoro, viikkotunnit ja aikataulu hylkäävät ehdokkaan. Siirtymäaika, tuttu asiakas ja tiukka aikataulu vaikuttavat vain järjestykseen (100 − siirtymämin + 25 tuttu asiakas − 10 alle 10 min väljyys).
- **Ihminen hyväksyy.** Kokonaisehdotus näytetään esikatseluna ennen kuin se tehdään.
- **Ahne algoritmi.** Avoimet kohteet käsitellään aikajärjestyksessä, ja jokainen valinta huomioidaan seuraavissa. Ratkaisu on ennustettava ja helppo selittää, mutta ei aina optimaalinen.
- **Liiketoimintalogiikka on erotettu käyttöliittymästä.** `src/domain/` sisältää puhtaat funktiot (ei Reactia), joten ne voi testata suoraan ja siirtää myöhemmin palvelimelle.
- **Teknologiat:** React + TypeScript (strict) + Vite, testit Vitestillä. Ei tietokantaa eikä palvelinta, koska demo ei sitä tarvitse.

## Rakenne

```
src/
  domain/
    types.ts            tietomalli
    areas.ts            alueet, siirtymäaika-arvio, aikamuotoilu
    scheduling.ts       ehdokkaiden arviointi, tilamuutokset, kokonaisehdotus
    scheduling.test.ts  yksikkötestit
  data/demoData.ts      kuvitteellinen päivä (7 siivoojaa, 13 kohdetta)
  state.ts              sovelluksen tila (useReducer), ilmoitukset ja loki
  components/           aikajana, kohdepaneeli, ehdotuksen esikatselu, ilmoitukset
```

## Testaus

- 15 yksikkötestiä (`npm test`): jokainen hylkäyssääntö, järjestys (tuttu asiakas ohittaa lähempänä olevan), avainvaroitus, aiemman määrityksen huomioiminen, kokonaisehdotuksen lopputulos, ettei ehdotus koskaan tuota päällekkäisiä kohteita, ja että funktiot eivät muuta syötettään.
- Päätyönkulku on käyty läpi selaimessa automaattisella Playwright-skriptillä (poissaolo → ehdotus → hyväksyntä → soitto → kirjaus). Konsolissa ei ollut virheitä.

## Keskeneräistä ja jatkokehitys

- **Siirtymäajat** ovat karkea arvio alueiden välisestä etäisyydestä. Oikeassa käytössä tilalle tulisi reitityspalvelu (esim. HSL Digitransit) ja tarkat osoitteet.
- **Optimointi:** ahne algoritmi voi jättää ratkaisun löytämättä, jos kohteiden järjestyksen vaihtaminen auttaisi. Seuraava askel olisi kokeilla kaikki yhdistelmät pienille määrille tai käyttää kokonaislukuoptimointia.
- **Kohteen siirto ajassa:** demo vaihtaa vain tekijää. Usein kohteen voisi myös siirtää samana päivänä myöhemmäksi asiakkaan luvalla.
- **Tietojen tallennus:** tila on vain selaimen muistissa. Sivun päivitys palauttaa demon alkutilaan.
- **Kirjautuminen, käyttöoikeudet ja oikea viestien lähetys** (tekstiviesti, sähköposti) puuttuvat tarkoituksella.
- **Mobiilinäkymä:** aikajana vierii vaakasuunnassa, mutta varsinaista puhelinnäkymää siivoojille ei ole.

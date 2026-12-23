import { useEffect } from "react";
import GitHubYear from "../components/GitHubYear/GitHubYear";
import Journey from "../components/Journey/Journey";
import Sqb from "../worlds/Sqb";
import Mahfazati from "../worlds/Mahfazati";
import Hr from "../worlds/Hr";
import Email from "../worlds/Email";
import Neuro from "../worlds/Neuro";
import Clients from "../worlds/Clients";
import Booth from "../worlds/Booth";
import Devices from "../worlds/Devices";
import Bench from "../worlds/Bench";
import Edge from "../components/Edge/Edge";

// Everything under the first screen. It is its own download, so the photo and the name
// never wait for it.
export default function Rest() {
  // Nothing animates while it is off screen: a phone only pays for what it shows
  useEffect(() => {
    const io = new IntersectionObserver((all) => all.forEach((e) => e.target.toggleAttribute("data-away", !e.isIntersecting)), { rootMargin: "120px" });
    document.querySelectorAll("#main section").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);
  return (
    <>
      <div id="work">
        <Edge from="#0a0a0c" to="#ffffff" />
        <Sqb />
        <Edge from="#ffffff" to="#0a0a0c" />
        <Hr />
        <Edge from="#0a0a0c" to="#8520b2" hot="#ffffff" />
        <Mahfazati />
        <Edge from="#8520b2" to="#ebe4f1" hot="#17101d" />
        <Email />
        <Edge from="#ebe4f1" to="#f6d9ff" />
        <Booth />
        <Edge from="#f6d9ff" to="#040406" />
        <Neuro />
        <Edge from="#040406" to="#f7f5f9" />
        <Clients />
        <Edge from="#f7f5f9" to="#0d0b20" />
        <Devices />
        <Edge from="#0d0b20" to="#efe9f3" />
        <Bench />
        <Edge from="#efe9f3" to="#0a0a0c" />
      </div>
      <GitHubYear />
      <Journey />
    </>
  );
}

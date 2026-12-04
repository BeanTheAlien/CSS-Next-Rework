/* eslint-disable react-hooks/set-state-in-effect */
import Cat from "@/app/anim/Cat";
import { SvLayoutWidgetList, Template } from "@/app/server/server";
import { fmtRoute, FormatRoute, widgetRoute, WidgetRoute } from "@/app/sv";
import { createProcessor } from "@/app/wid/processor";
import { useSearchParams } from "next/navigation";
import React, { JSX } from "react";
import { useEffect, useState } from "react";

export default function Editor() {
    const [room, setRoom] = useState<string>();
    const param = useSearchParams();
    if(param.has("room")) setRoom(param.get("room")!);
    const [wid, setWid] = useState<SvLayoutWidgetList[]>();
    const [amWait, setWait] = useState(false);
    const [elm, setElm] = useState<JSX.Element>();
    const [tab, setTab] = useState<"design" | "inspector" | "template">("design");
    const wids = (x: WidgetRoute["view"][1]["message"]) => x.flatMap(({ widget }) => widget);
    useEffect(() => {
        if(!room) return;
        setWait(true);
        (async () => {
            setWid(wids((await widgetRoute.json("view", { room })).message));
        })();
        setWait(false);
    }, [room]);
    const proc = createProcessor(undefined, undefined);
    // TODO:
    // add a toolbar
    return <div>
        {!wid ? <div>
                <p>No widgets available. You might need to enter a room.</p>
                <input type="text" placeholder="Enter a room..." onBlur={(e) => setRoom(e.currentTarget.value)}/>
            </div> :
        <div>
            <div style={{ maxWidth: "80vw", maxHeight: "80vh" }} onClick={() => {
                setElm(undefined);
                setTab("design");
            }}>
                {// TODO: use React.cloneElement
                    // and assign onClick to active elm
                    // then show toolbar
                }
                {wid && wid.map(proc).filter(x => !!x).map(x => React.cloneElement(x, {
                        onClick: () => {
                            setElm(x);
                            setTab("inspector");
                        }
                    }))}
            </div>
            <button onClick={async () => {
                if(!room) return;
                setWait(true);
                await widgetRoute.json("make", { room, widget: wid });
                setWait(false);
            }}>Upload (Create)</button>
            <button onClick={async () => {
                if(!room) return;
                setWait(true);
                await widgetRoute.json("dust", { room, widget: wid });
                setWait(false);
            }}>Upload (Update)</button>
            <button onClick={() => {
                setWait(true);
                const url = URL.createObjectURL(new Blob([JSON.stringify(wid, null, 4)], { type: "application/json" }));
                const elm = document.createElement("a");
                elm.href = url;
                elm.download = "design.json";
                elm.click();
                URL.revokeObjectURL(url);
                setWait(false);
                console.log("Downloaded design.");
            }}>Save Design</button>
            <button onClick={() => setWid(undefined)}>Unload Design</button>
            {/**
             * TODO:
             * add different tabs
             * with buttons for each tab
             * (design, inspector, templates)
             * also pop tab automatically (click project => design, active elm => inspector)
            */}
            <div style={{ position: "fixed", bottom: "0px", width: "100%", display: "flex", gap: "15px" }}>
                {/**
                 * TODO: add 'Tab' component and insert here
                 * (also highlight text if active tab)
                 */}
            </div>
            <div style={{ position: "fixed", width: "100%", display: "flex", justifyContent: "space-evenly", alignItems: "center" }}>
                {Object.keys(Template).map(x => {
                    return <button style={{ fontWeight: "bold", borderRadius: "10px", backgroundColor: "#06699b" }} onClick={() => {
                        setWid(Template[x as keyof typeof Template] as unknown as SvLayoutWidgetList[]);
                    }}>{x.charAt(0).toUpperCase() + x.slice(1).toLowerCase()}</button>
                })}
            </div>
        </div>}
        <Cat apd={false} show={amWait}/>
    </div>
}
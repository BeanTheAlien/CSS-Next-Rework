/* eslint-disable react-hooks/set-state-in-effect */
import Cat from "@/app/anim/Cat";
import { SvLayoutWidgetList, Template, TemplateAttrib } from "@/app/server/server";
import { fmtRoute, FormatRoute, widgetRoute, WidgetRoute } from "@/app/sv";
import { createProcessor } from "@/app/wid/processor";
import { useSearchParams } from "next/navigation";
import React, { JSX, useRef } from "react";
import { useEffect, useState } from "react";
import { SvLayoutWidgetTags } from "../../server/server";
import Image from "next/image";

type DeepKeyOf<T> = T extends object
    ? { [K in keyof T]-?: K extends string ? K | DeepKeyOf<T[K]> : never }[keyof T]
    : never;
type DeepValueOf<T, K extends string> = T extends object
    ? { [P in keyof T]: P extends K ? T[P] : DeepValueOf<T[P], K> }[keyof T]
    : never;

const updateDeepKey = <T,>(value: T, key: string, next: unknown): T => {
    if(Array.isArray(value)) return value.map(child => updateDeepKey(child, key, next)) as T;
    if(!value || typeof value !== "object") return value;
    return Object.fromEntries(Object.entries(value).map(([childKey, child]) => [
        childKey,
        childKey === key ? next : updateDeepKey(child, key, next)
    ])) as T;
};

function Tabs<T extends readonly string[], K extends T[number]>({ tabs, tab, map, dtab }: { tabs: T, tab: K, map: Record<K, JSX.Element>, dtab: React.Dispatch<React.SetStateAction<K>> }) {
    return <div style={{ position: "fixed", bottom: "0px", width: "100%" }}>
        <div style={{ display: "flex", flexDirection: "row", gap: "15px" }}>{tabs.map(x => {
            return <span style={{ fontWeight: x == tab ? "300" : "800" }} onClick={() => dtab(x as K)} key={x}>{x}</span>
        })}</div>
        <div>{map[tab]}</div>
    </div>
}
export default function Editor() {
    const [room, setRoom] = useState<string>();
    const param = useSearchParams();
    if(param.has("room")) setRoom(param.get("room")!);
    const [wid, setWid] = useState<SvLayoutWidgetList[]>();
    const [amWait, setWait] = useState(false);
    const [elm, setElm] = useState<JSX.Element>();
    const [elmSrc, setSrc] = useState<SvLayoutWidgetList>();
    const __tabs = ["design", "inspector", "template"] as const;
    type ETab = typeof __tabs[number];
    const [tab, setTab] = useState<ETab>("design");
    const [rqIns, setRqI] = useState<SvLayoutWidgetList["type"]>();
    const [tins, setTIns] = useState<keyof typeof Template>();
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
    const __inspect = (x: JSX.Element, src?: SvLayoutWidgetList) => {
        setElm(x);
        setSrc(src);
        setTab("inspector");
        setRqI(undefined);
    }
    // TODO:
    // add a toolbar
    return <div>
        {!wid ? <div>
                <p>No widgets available. You might need to enter a room.</p>
                <input type="text" placeholder="Enter a room..." onBlur={(e) => setRoom(e.currentTarget.value)}/>
                Or, <button onClick={() => setWid([])}>Start An Empty Design</button>
            </div> :
        <div>
            <div style={{ maxWidth: "80vw", maxHeight: "80vh" }} onClick={() => {
                // clicking underlying background
                // returns to design tab
                setElm(undefined);
                setSrc(undefined);
                setTab("design");
                setRqI(undefined);
            }}>
                {wid && wid.map(proc).filter(x => !!x).map((x, i) => {
                        const out = React.cloneElement(x, {
                            onClick: () => __inspect(x, wid[i])
                        });
                        // if the requested-to-be-inspected
                        // inspection type matches the src
                        // element tag type, then inspect this
                        if(rqIns && wid[i].type == rqIns) __inspect(out, wid[i]);
                        return out;
                    }
                )}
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
            <Tabs tabs={__tabs} tab={tab} dtab={setTab} map={{
                design: <div>{SvLayoutWidgetTags.map(x => {
                    const inp = <input type="checkbox" checked={wid && wid.some(y => y.type == x)} onChange={(e) => {
                        const c = e.currentTarget.checked;
                        if(!wid) return;
                        if(c) setWid(wid.concat({
                            type: x,
                            props: {
                                id: "",
                                config: {
                                    bg: "#fff",
                                    txClr: "#000"
                                }
                            }
                        }));
                        else setWid(wid.filter(y => y.type != x));
                    }}/>
                    return <p onClick={() => {
                        // only request inspection when checked
                        // (that's when it will be rendered)
                        if(inp.props.checked) setRqI(x)
                    }} key={x}>{inp} {x.charAt(0).toUpperCase() + x.slice(1).toLowerCase()}</p>
                })}</div>,
                inspector: <div>
                    {!elm ? "No active element. Select an element to start inspecting." :
                        (!elmSrc ? "Inspection Error: No Widget Source for active element." : (() => {
                            const __change = <D extends DeepKeyOf<typeof elmSrc>>(k: D, v: DeepValueOf<typeof elmSrc, D>) => {
                                setWid(wid.map(x => x.type != elmSrc.type ? x : updateDeepKey(x, k, v)));
                            }
                            return <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                                <input placeholder="Element ID..." value={elmSrc.props.id} onBlur={(e) => __change("id", e.currentTarget.value)}/>
                                <input type="number" value={elmSrc.props.width} name="width" min={0} onBlur={(e) => __change("width", Number(e.currentTarget.value))}/>
                                <label htmlFor="width">Width</label>
                                <input type="number" value={elmSrc.props.height} name="height" min={0} onBlur={(e) => __change("width", Number(e.currentTarget.value))}/>
                                <label htmlFor="height">Height</label>
                                <input type="number" value={elmSrc.props.row} name="row" min={0} onBlur={(e) => __change("row", Number(e.currentTarget.value))}/>
                                <label htmlFor="row">Rows</label>
                                <input type="number" value={elmSrc.props.col} name="col" min={0} onBlur={(e) => __change("col", Number(e.currentTarget.value))}/>
                                <label htmlFor="col">Columns</label>
                                <input type="color" value={elmSrc.props.config.txClr} name="txclr" onBlur={(e) => __change("txClr", e.currentTarget.value)}/>
                                <label htmlFor="txclr">Text Color</label>
                                <input type="color" value={elmSrc.props.config.bg} name="bg" onBlur={(e) => __change("bg", e.currentTarget.value)}/>
                                <label htmlFor="bg">Background Color</label>
                                {elmSrc.type == "txbox" && <input placeholder="Textbox text..." value={elmSrc.props.config.text} name="tx" onBlur={(e) => __change("text", e.currentTarget.value)}/>}
                            </div>
                        })())}
                </div>,
                template: <div style={!tins ? { display: "flex", justifyContent: "space-evenly", alignItems: "center" } : {}}>
                        {!tins ? Object.keys(Template).map(x => {
                            return <button style={{ fontWeight: "bold", borderRadius: "10px", backgroundColor: "#06699b" }} onClick={() => {
                                // setWid(Template[x as keyof typeof Template] as unknown as SvLayoutWidgetList[]);
                                setTIns(x as keyof typeof Template);
                            }} key={x}>{x.charAt(0).toUpperCase() + x.slice(1).toLowerCase()}</button>
                        }) : <div style={{ display: "flex", flexDirection: "row" }}>
                                <Image src={TemplateAttrib[tins].pre ?? "file.svg"} alt="template preview pic" style={{ width: "75%", height: "75%" }}/>
                                <div style={{ display: "flex", flexDirection: "column" }}>
                                    <h1>{TemplateAttrib[tins].head}</h1>
                                    <p style={{ fontSize: "10px", color: "lightgray" }}>Authored by {TemplateAttrib[tins].author}</p>
                                    <p>{TemplateAttrib[tins].body}</p>
                                    <div style={{ marginBottom: "15px" }}/>
                                    <button style={{ fontWeight: "bold", borderRadius: "10px", backgroundColor: "#06699b" }} onClick={() => {
                                        setWid(Template[tins] as unknown as SvLayoutWidgetList[]);
                                    }}>Use This Template</button>
                                </div>
                            </div>
                        }
                </div>
            }}/>
        </div>}
        <Cat apd={false} show={amWait}/>
    </div>
}
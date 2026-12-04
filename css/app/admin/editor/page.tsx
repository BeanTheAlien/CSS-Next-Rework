/* eslint-disable react-hooks/set-state-in-effect */
import Cat from "@/app/anim/Cat";
import { fmtRoute, FormatRoute, widgetRoute, WidgetRoute } from "@/app/sv";
import { createProcessor } from "@/app/wid/processor";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function Editor() {
    const [room, setRoom] = useState<string>();
    const param = useSearchParams();
    if(param.has("room")) setRoom(param.get("room")!);
    const [wid, setWid] = useState<WidgetRoute["view"][1]>();
    const [amWait, setWait] = useState(false);
    useEffect(() => {
        if(!room) return;
        setWait(true);
        (async () => {
            setWid(await widgetRoute.json("view", { room }));
        })();
        setWait(false);
    }, [room]);
    const proc = createProcessor(undefined, undefined);
    // TODO:
    // add a toolbar
    // maybe 'Templates' section?
    // also a 'Upload' button
    // and a 'Save Design' button
    return <div>
        {!wid ? <div>
                <p>No widgets available. You might need to enter a room.</p>
                <input type="text" placeholder="Enter a room..." onBlur={(e) => setRoom(e.currentTarget.value)}/>
            </div> :
        (wid && wid.message.flatMap(({ widget }) => widget.map(proc)))}
        <Cat apd={false} show={amWait}/>
    </div>
}
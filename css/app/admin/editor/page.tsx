import { fmtRoute, FormatRoute } from "@/app/sv";
import { createProcessor } from "@/app/wid/processor";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function Editor() {
    const [room, setRoom] = useState<string>();
    const param = useSearchParams();
    if(param.has("room")) setRoom(param.get("room")!);
    const [fmt, setFmt] = useState<FormatRoute["peek"][1]>();
    useEffect(() => {
        if(!room) return;
        (async () => {
            setFmt(await fmtRoute.json("peek", { room }));
        })();
    }, [room]);
    const proc = createProcessor(undefined, undefined);
    return <div>
        {!fmt ? <div>
                <p>No format available. You might need to enter a room.</p>
                <input type="text" placeholder="Enter a room..." onBlur={(e) => setRoom(e.currentTarget.value)}/>
            </div> :
            null}
    </div>
}
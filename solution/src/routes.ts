// Move or fire for the specified number of simulation ticks. No position writes.
export interface Segment {keys: string[], frames: number}
const hold = (key: string, frames: number): Segment => ({keys:key ? ['Key'+key] : [], frames})
export const winRoute: Segment[] = [
    hold('L',13),hold('',19),hold('J',13),hold('',19),hold('I',13),hold('',11),hold('S',42),
    hold('L',25),hold('',19),hold('J',25),hold('',19),hold('D',24),hold('W',48),
    hold('J',25),hold('',5),hold('S',48),hold('A',24),hold('S',42)
]
export const routeFrame = (frame: number) => {
    for (const segment of winRoute) {
        if (frame < segment.frames) return segment.keys
        frame -= segment.frames
    }
    return []
}

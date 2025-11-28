<script lang="ts">
    import { Button } from "$lib/components/ui/button";
    import { Label } from "$lib/components/ui/label";
    import { Slider } from "$lib/components/ui/slider";
    import { Input } from "$lib/components/ui/input";
    import { editorState } from "$lib/stores/editorState.svelte";
    import * as fabric from "fabric";
    import {
        Star,
        Heart,
        Smile,
        Zap,
        Cloud,
        Sun,
        Moon,
        Music,
        ThumbsUp,
        MessageCircle,
    } from "lucide-svelte";

    let opacity = $state(100);
    let stickerColor = $state("#000000");

    $effect(() => {
        if (editorState.activeObject) {
            opacity = (editorState.activeObject.opacity || 1) * 100;
            // Try to get color from the first object if it's a group, or the object itself
            if (editorState.activeObject.type === "group") {
                // @ts-ignore
                const objects = editorState.activeObject.getObjects();
                if (objects.length > 0) {
                    stickerColor = (objects[0].fill as string) || "#000000";
                }
            } else {
                stickerColor =
                    (editorState.activeObject.fill as string) || "#000000";
            }
        }
    });

    const stickers = [
        {
            name: "Star",
            icon: Star,
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
        },
        {
            name: "Heart",
            icon: Heart,
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
        },
        {
            name: "Smile",
            icon: Smile,
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" x2="9.01" y1="9" y2="9"/><line x1="15" x2="15.01" y1="9" y2="9"/></svg>',
        },
        {
            name: "Zap",
            icon: Zap,
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
        },
        {
            name: "Cloud",
            icon: Cloud,
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19c0-3.037-2.463-5.5-5.5-5.5S6.5 15.963 6.5 19"/><path d="M17.5 19c2.485 0 4.5-2.015 4.5-4.5S19.985 10 17.5 10c-.3 0-.59.03-.87.09C16.1 7.2 13.3 5 10 5 6.13 5 3 8.13 3 12c0 3.37 2.38 6.18 5.57 6.87"/></svg>',
        },
    ];

    function addSticker(svgString: string) {
        if (!editorState.canvasInstance) return;

        fabric.loadSVGFromString(svgString).then(({ objects, options }) => {
            // Filter out nulls and cast to FabricObject
            const validObjects = objects.filter(
                (obj) => obj !== null,
            ) as fabric.FabricObject[];

            if (validObjects.length > 0) {
                const obj = fabric.util.groupSVGElements(validObjects, options);
                obj.set({
                    left: 100,
                    top: 100,
                    scaleX: 3,
                    scaleY: 3,
                    fill: stickerColor, // Use current selected color
                });
                // Also set fill for all child objects if it's a group
                if (obj.type === "group") {
                    // @ts-ignore
                    obj.getObjects().forEach((child) => {
                        child.set({ fill: stickerColor, stroke: stickerColor });
                    });
                }

                editorState.canvasInstance?.add(obj);
                editorState.canvasInstance?.setActiveObject(obj);
                editorState.canvasInstance?.renderAll();
                editorState.updateLayers();
            }
        });
    }

    function updateOpacity(val: number) {
        if (editorState.activeObject) {
            editorState.activeObject.set("opacity", val / 100);
            editorState.canvasInstance?.renderAll();
            opacity = val;
        }
    }

    function updateColor(e: Event) {
        const val = (e.target as HTMLInputElement).value;
        stickerColor = val;

        if (editorState.activeObject) {
            editorState.activeObject.set("fill", val);

            if (editorState.activeObject.type === "group") {
                // @ts-ignore
                editorState.activeObject.getObjects().forEach((child) => {
                    child.set({ fill: val, stroke: val });
                });
            }

            editorState.canvasInstance?.renderAll();
        }
    }
</script>

<div class="flex flex-col gap-4">
    <div class="grid grid-cols-4 gap-4">
        {#each stickers as sticker}
            {@const Icon = sticker.icon}
            <Button
                variant="outline"
                class="h-16 flex flex-col gap-1 p-2"
                onclick={() => addSticker(sticker.svg)}
            >
                <Icon class="w-6 h-6" />
                <span class="text-[10px]">{sticker.name}</span>
            </Button>
        {/each}
    </div>

    {#if editorState.activeObject && (editorState.activeObject.type === "group" || editorState.activeObject.type === "path")}
        <div class="space-y-4 border-t pt-4">
            <div class="space-y-2">
                <Label>Color</Label>
                <div class="flex items-center gap-2">
                    <input
                        type="color"
                        value={stickerColor}
                        oninput={updateColor}
                        class="h-9 w-9 p-0 border rounded cursor-pointer"
                    />
                    <span class="text-xs text-muted-foreground"
                        >{stickerColor}</span
                    >
                </div>
            </div>
            <div class="space-y-2">
                <Label>Opacity (%)</Label>
                <Slider
                    type="single"
                    value={opacity}
                    max={100}
                    step={1}
                    onValueChange={updateOpacity}
                />
            </div>
        </div>
    {/if}
</div>

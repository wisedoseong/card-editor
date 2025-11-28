<script lang="ts">
    import { Button } from "$lib/components/ui/button";
    import { editorState } from "$lib/stores/editorState.svelte";
    import { Trash2, GripVertical } from "lucide-svelte";
    import * as fabric from "fabric";

    // Fix Vite import error for CommonJS module
    // import MobileDragDrop from "mobile-drag-drop";
    // const { polyfill } = MobileDragDrop;

    // import ScrollBehaviour from "mobile-drag-drop/scroll-behaviour";
    // const { scrollBehaviourDragImageTranslateOverride } = ScrollBehaviour;

    // import "mobile-drag-drop/default.css";

    let draggingId = $state<string | null>(null);
    let dropTargetId = $state<string | null>(null);
    let debugInfo = $state("Ready");

    // Ensure IDs exist on mount and init polyfill
    $effect(() => {
        // Init mobile drag drop polyfill
        // polyfill({
        //     dragImageTranslateOverride:
        //         scrollBehaviourDragImageTranslateOverride,
        // });

        if (editorState.canvasInstance) {
            editorState.updateLayers();

            // Ensure ID is preserved in serialization
            const originalToJSON = editorState.canvasInstance.toJSON;
            editorState.canvasInstance.toJSON = function (
                propertiesToInclude: string[] = [],
            ) {
                // @ts-ignore
                return originalToJSON.call(this, [
                    ...propertiesToInclude,
                    "id",
                ]);
            };
        }
    });

    function selectLayer(obj: fabric.Object) {
        if (editorState.canvasInstance) {
            editorState.canvasInstance.setActiveObject(obj);
            editorState.canvasInstance.renderAll();
        }
    }

    function deleteLayer(obj: fabric.Object, e: Event) {
        e.stopPropagation();
        if (editorState.canvasInstance) {
            editorState.canvasInstance.remove(obj);
            editorState.canvasInstance.renderAll();
            editorState.updateLayers();
        }
    }

    function getLayerName(obj: fabric.Object) {
        if (obj.type === "i-text" || obj.type === "text") {
            // @ts-ignore
            return obj.text;
        } else if (obj.type === "image") {
            return "Image";
        } else if (obj.type === "group") {
            return "Sticker";
        }
        return obj.type;
    }

    function getLayerPreview(obj: fabric.Object) {
        return obj.toDataURL({
            format: "png",
            multiplier: 0.5,
        });
    }

    // Custom Mobile Drag & Drop Logic
    let touchDragItem: fabric.Object | null = null;
    let touchDragElement: HTMLElement | null = null;
    let touchClone: HTMLElement | null = null;
    let touchStartX = 0;
    let touchStartY = 0;
    let isDragging = false;

    function handleTouchStart(e: TouchEvent, layer: fabric.Object) {
        // Do NOT prevent default here to allow click/scroll until we are sure it's a drag
        // if (e.cancelable) e.preventDefault();

        const touch = e.touches[0];
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;

        const target = e.currentTarget as HTMLElement;

        touchDragItem = layer;
        touchDragElement = target;
        isDragging = false;

        // @ts-ignore
        draggingId = layer.id;
    }

    function handleTouchMove(e: TouchEvent) {
        if (!touchDragItem || !touchDragElement) return;

        const touch = e.touches[0];
        const dx = touch.clientX - touchStartX;
        const dy = touch.clientY - touchStartY;

        // Only start dragging if moved more than 5px
        if (!isDragging && Math.sqrt(dx * dx + dy * dy) > 5) {
            isDragging = true;

            // Create clone now
            touchClone = touchDragElement.cloneNode(true) as HTMLElement;
            touchClone.style.position = "fixed";
            touchClone.style.width = `${touchDragElement.offsetWidth}px`;
            touchClone.style.opacity = "0.8";
            touchClone.style.pointerEvents = "none";
            touchClone.style.zIndex = "9999";
            touchClone.style.transform = "translate(-50%, -50%)";
            document.body.appendChild(touchClone);
            debugInfo = `TouchDrag: ${draggingId}`;
        }

        if (isDragging) {
            if (e.cancelable) e.preventDefault(); // Stop scrolling now

            if (touchClone) {
                touchClone.style.left = `${touch.clientX}px`;
                touchClone.style.top = `${touch.clientY}px`;

                // Find potential drop target
                touchClone.style.display = "none";
                const elementUnder = document.elementFromPoint(
                    touch.clientX,
                    touch.clientY,
                );
                touchClone.style.display = "block";

                const dropTarget = elementUnder?.closest("[data-layer-id]");
                if (dropTarget) {
                    const id = dropTarget.getAttribute("data-layer-id");
                    if (id && id !== draggingId) {
                        dropTargetId = id;
                    } else {
                        dropTargetId = null;
                    }
                } else {
                    dropTargetId = null;
                }
            }
        }
    }

    function handleTouchEnd(e: TouchEvent) {
        if (!touchDragItem) return;

        if (!isDragging) {
            // It was a click!
            selectLayer(touchDragItem);
        } else {
            // It was a drag
            if (dropTargetId && dropTargetId !== draggingId) {
                console.log(`Touch Drop: ${draggingId} -> ${dropTargetId}`);
                performLayerMove(draggingId!, dropTargetId);
            }
        }

        // Clean up
        if (touchClone) {
            document.body.removeChild(touchClone);
            touchClone = null;
        }

        touchDragItem = null;
        touchDragElement = null;
        draggingId = null;
        dropTargetId = null;
        isDragging = false;
        debugInfo = "Ready";
    }

    // Extracted move logic to be shared between Mouse and Touch
    function performLayerMove(dragId: string, targetId: string) {
        console.log(`performLayerMove: ${dragId} -> ${targetId}`);
        editorState.moveLayer(dragId, targetId);
        debugInfo = "Moved!";
    }

    // Drag and Drop Handlers (Mouse)
    function handleDragStart(e: DragEvent, layer: fabric.Object) {
        // @ts-ignore
        const id = layer.id;
        draggingId = id;
        debugInfo = `DragStart: ${id}`;
        if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData("text/plain", id);
            e.dataTransfer.setDragImage(e.target as Element, 0, 0);
        }
    }

    function handleDragOver(e: DragEvent, layer: fabric.Object) {
        e.preventDefault(); // CRITICAL: Allows drop
        if (e.dataTransfer) {
            e.dataTransfer.dropEffect = "move";
        }
        // @ts-ignore
        dropTargetId = layer.id;
    }

    function handleDrop(e: DragEvent, targetLayer: fabric.Object) {
        e.preventDefault();
        e.stopPropagation(); // Stop bubbling
        dropTargetId = null;

        const draggedLayerId =
            draggingId || e.dataTransfer?.getData("text/plain");

        // @ts-ignore
        const targetId = targetLayer.id;

        debugInfo = `Drop: ${draggedLayerId} -> ${targetId}`;

        if (!draggedLayerId || !targetId || draggedLayerId === targetId) {
            return;
        }

        performLayerMove(draggedLayerId, targetId);
        draggingId = null;
    }
    function nonPassiveTouchMove(
        node: HTMLElement,
        handler: (e: TouchEvent) => void,
    ) {
        const options = { passive: false };
        node.addEventListener("touchmove", handler, options);
        return {
            destroy() {
                node.removeEventListener("touchmove", handler, options as any);
            },
        };
    }
</script>

<div class="flex flex-col gap-2">
    <!-- Debug Info -->
    <div
        class="text-xs text-red-500 p-2 border border-dashed bg-yellow-50 break-all hidden"
    >
        {debugInfo}
    </div>

    {#if editorState.layers.length === 0}
        <div class="text-center text-muted-foreground py-8">
            No layers yet. Add some objects!
        </div>
    {:else}
        <div class="flex flex-col gap-2">
            {#each editorState.layers as layer ((layer as any).id || layer)}
                <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
                <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
                <div
                    role="listitem"
                    draggable="true"
                    data-layer-id={(layer as any).id}
                    ondragstart={(e) => handleDragStart(e, layer)}
                    ondragover={(e) => handleDragOver(e, layer)}
                    ondrop={(e) => handleDrop(e, layer)}
                    ontouchstart={(e) => handleTouchStart(e, layer)}
                    use:nonPassiveTouchMove={handleTouchMove}
                    ontouchend={handleTouchEnd}
                    class="flex items-center justify-between p-2 border rounded-md bg-white hover:bg-gray-50 cursor-pointer transition-colors select-none touch-none
                    {editorState.activeObject === layer
                        ? 'border-primary ring-1 ring-primary'
                        : ''} 
                    {(layer as any).id === draggingId ? 'opacity-50' : ''}
                    {(layer as any).id === dropTargetId &&
                    (layer as any).id !== draggingId
                        ? 'border-t-2 border-t-blue-500'
                        : ''}"
                    onclick={() => selectLayer(layer)}
                    onkeydown={(e) => e.key === "Enter" && selectLayer(layer)}
                    tabindex="0"
                >
                    <div
                        class="flex items-center gap-2 overflow-hidden flex-1 pointer-events-none"
                    >
                        <GripVertical
                            class="w-4 h-4 text-gray-400 cursor-move shrink-0"
                        />
                        <div
                            class="w-8 h-8 bg-gray-100 rounded border shrink-0 flex items-center justify-center overflow-hidden"
                        >
                            <img
                                src={getLayerPreview(layer)}
                                alt="Layer"
                                class="max-w-full max-h-full object-contain"
                                draggable="false"
                            />
                        </div>
                        <span class="text-sm truncate flex-1"
                            >{getLayerName(layer)}</span
                        >
                    </div>

                    <div class="flex items-center gap-1 shrink-0">
                        <Button
                            variant="ghost"
                            size="icon"
                            class="h-6 w-6 text-red-500 hover:text-red-600"
                            onclick={(e) => deleteLayer(layer, e)}
                        >
                            <Trash2 class="w-3 h-3" />
                        </Button>
                    </div>
                </div>
            {/each}
        </div>
    {/if}
</div>

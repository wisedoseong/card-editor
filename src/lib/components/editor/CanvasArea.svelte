<script lang="ts">
    import { onMount, onDestroy } from "svelte";
    import * as fabric from "fabric";
    import { editorState } from "$lib/stores/editorState.svelte";

    let canvasEl: HTMLCanvasElement;
    let containerEl: HTMLDivElement;
    let resizeObserver: ResizeObserver;

    onMount(() => {
        if (!canvasEl) return;

        // Initialize Fabric canvas
        const canvas = new fabric.Canvas(canvasEl, {
            width: containerEl.clientWidth,
            height: containerEl.clientHeight,
            backgroundColor: "#f3f4f6", // Outer background
            preserveObjectStacking: true,
            selection: false,
        });

        editorState.setCanvasInstance(canvas);

        // Create a clipping area (Photo Card)
        // We'll use a white rectangle to represent the card area
        // and a clipPath to restrict drawing to it.

        // Actually, a better approach for "Photo Card" editor is:
        // The canvas IS the photo card. We center it in the view.
        // But fabric canvas usually takes the whole container.
        // So we'll make the fabric canvas the size of the card, and center it in the container using CSS.
        // OR we keep full canvas and draw a "Card" rect.

        // Let's go with: Fabric canvas = Card Size.
        // And we scale the canvas CSS to fit the screen.

        updateCanvasSize();

        // Event listeners
        const updateState = () => {
            editorState.updateLayers();
        };

        editorState.updateLayers();
        editorState.saveHistory(); // Save initial state

        // Event Listeners
        canvas.on("selection:created", (e) => {
            editorState.setActiveObject(e.selected ? e.selected[0] : null);
        });
        canvas.on("selection:updated", (e) => {
            editorState.setActiveObject(e.selected ? e.selected[0] : null);
        });
        canvas.on("selection:cleared", () => {
            editorState.setActiveObject(null);
        });

        // History Events
        canvas.on("object:modified", () => editorState.saveHistory());
        canvas.on("object:added", () => {
            editorState.updateLayers();
            editorState.saveHistory();
        });
        canvas.on("object:removed", () => {
            editorState.updateLayers();
            editorState.saveHistory();
        });

        // Initial test object
        const text = new fabric.IText("Hello World", {
            left: 50,
            top: 50,
            fontFamily: "sans-serif",
            fill: "#333",
            fontSize: 30,
        });
        canvas.add(text);
    });

    function updateCanvasSize() {
        if (!editorState.canvasInstance || !containerEl) return;

        const canvas = editorState.canvasInstance;
        const width = editorState.canvasWidth;
        const height = editorState.canvasHeight;

        canvas.setDimensions({ width, height });
        canvas.backgroundColor = "#ffffff"; // Card background
        canvas.renderAll();

        // Center the canvas in the container using CSS transform if needed,
        // but here we'll rely on the flex container to center the canvas element.
        // However, fabric sets explicit width/height on the wrapper.
        // We might need to scale it down if it's larger than the container.
    }

    // React to size changes
    $effect(() => {
        if (editorState.canvasWidth || editorState.canvasHeight) {
            updateCanvasSize();
        }
    });

    onDestroy(() => {
        if (editorState.canvasInstance) {
            editorState.canvasInstance.dispose();
            editorState.setCanvasInstance(null);
        }
    });
</script>

<div
    class="w-full h-full bg-gray-200 overflow-auto flex items-center justify-center p-8"
    bind:this={containerEl}
>
    <div class="shadow-lg">
        <canvas bind:this={canvasEl}></canvas>
    </div>
</div>

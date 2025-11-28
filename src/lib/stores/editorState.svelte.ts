import type { Canvas, Object as FabricObject } from 'fabric';

// Module-level variable to store the raw canvas instance
// This ensures it is NEVER proxied by Svelte
let rawCanvasInstance: Canvas | null = null;

class EditorState {
    selectedTool = $state<string | null>(null);
    activeObject = $state<FabricObject | null>(null);

    // Getter for the raw canvas
    get canvasInstance() {
        return rawCanvasInstance;
    }

    // Setter for the raw canvas
    setCanvasInstance(canvas: Canvas | null) {
        rawCanvasInstance = canvas;
    }

    history = $state<string[]>([]);
    historyIndex = $state<number>(-1);
    canvasBackground = $state<string>('#ffffff');

    // Flag to prevent saving history during undo/redo operations
    private isLoadingHistory = false;

    // Canvas Size (Default to 55x85mm ratio approx 325x500px for mobile view)
    canvasWidth = $state(325);
    canvasHeight = $state(500);

    // Layers
    layers = $state<FabricObject[]>([]);

    setSelectedTool(tool: string | null) {
        this.selectedTool = tool;
    }

    setActiveObject(obj: FabricObject | null) {
        // We might want to store the raw object here too, but for UI binding 
        // we often need properties. However, calling methods on the proxy fails.
        // For now, let's keep it reactive but be careful to use the raw canvas 
        // to get the active object when calling methods.
        this.activeObject = obj;
    }

    // Canvas Actions (Encapsulated to ensure raw object usage)
    moveForward() {
        if (rawCanvasInstance) {
            const activeObj = rawCanvasInstance.getActiveObject();
            if (activeObj) {
                rawCanvasInstance.bringObjectForward(activeObj);
                rawCanvasInstance.requestRenderAll();
                this.updateLayers();
                this.saveHistory();
            }
        }
    }

    sendBackwards() {
        if (rawCanvasInstance) {
            const activeObj = rawCanvasInstance.getActiveObject();
            if (activeObj) {
                rawCanvasInstance.sendObjectBackwards(activeObj);
                rawCanvasInstance.requestRenderAll();
                this.updateLayers();
                this.saveHistory();
            }
        }
    }

    deleteActiveObject() {
        if (rawCanvasInstance) {
            const activeObj = rawCanvasInstance.getActiveObject();
            if (activeObj) {
                rawCanvasInstance.remove(activeObj);
                rawCanvasInstance.discardActiveObject();
                rawCanvasInstance.requestRenderAll();
                this.updateLayers();
                this.saveHistory();
                this.activeObject = null;
            }
        }
    }

    moveLayer(dragId: string, targetId: string) {
        if (!rawCanvasInstance) return;

        // Find indices based on IDs (using the reactive layers array is fine for finding indices)
        const fromIndex = this.layers.findIndex((l) => (l as any).id === dragId);
        const toIndex = this.layers.findIndex((l) => (l as any).id === targetId);

        if (fromIndex !== -1 && toIndex !== -1) {
            const fabricObjects = rawCanvasInstance.getObjects();

            // Calculate target index in Fabric's stack
            // Fabric stack: [Back ... Front]
            // Our list: [Front ... Back] (reversed)

            let fabricToIndex = fabricObjects.length - 1 - toIndex;
            const fabricFromIndex = fabricObjects.length - 1 - fromIndex;
            const objectToMove = fabricObjects[fabricFromIndex];

            if (objectToMove) {
                rawCanvasInstance.moveObjectTo(objectToMove, fabricToIndex);
                rawCanvasInstance.requestRenderAll();
                this.updateLayers();
                this.saveHistory();
            }
        }
    }

    // History
    saveHistory() {
        // Don't save history if we're currently loading from history
        if (this.isLoadingHistory) {
            console.log('Skipping history save (loading in progress)');
            return;
        }

        if (rawCanvasInstance) {
            // If we're in the middle of history (after undo), remove future states
            if (this.historyIndex < this.history.length - 1) {
                this.history = this.history.slice(0, this.historyIndex + 1);
            }

            // Save canvas state including custom properties
            const json = JSON.stringify(rawCanvasInstance.toJSON());
            this.history.push(json);

            // Limit history to 50 states
            if (this.history.length > 50) {
                this.history.shift();
                // Don't increment index when we remove the oldest item
            } else {
                this.historyIndex++;
            }

            console.log(`History saved. Index: ${this.historyIndex}, Length: ${this.history.length}`);
        }
    }

    undo() {
        if (this.historyIndex > 0 && rawCanvasInstance) {
            this.historyIndex--;
            console.log(`Undo to index: ${this.historyIndex}`);
            const json = this.history[this.historyIndex];

            // Set flag to prevent saving history during load
            this.isLoadingHistory = true;

            rawCanvasInstance.loadFromJSON(JSON.parse(json)).then(() => {
                rawCanvasInstance?.discardActiveObject();
                rawCanvasInstance?.requestRenderAll();
                this.updateLayers();
                this.setActiveObject(null);

                // Re-enable history saving
                this.isLoadingHistory = false;
            });
        }
    }

    redo() {
        if (this.historyIndex < this.history.length - 1 && rawCanvasInstance) {
            this.historyIndex++;
            console.log(`Redo to index: ${this.historyIndex}`);
            const json = this.history[this.historyIndex];

            // Set flag to prevent saving history during load
            this.isLoadingHistory = true;

            rawCanvasInstance.loadFromJSON(JSON.parse(json)).then(() => {
                rawCanvasInstance?.discardActiveObject();
                rawCanvasInstance?.requestRenderAll();
                this.updateLayers();
                this.setActiveObject(null);

                // Re-enable history saving
                this.isLoadingHistory = false;
            });
        }
    }

    loadHistory(json: string) {
        if (rawCanvasInstance) {
            rawCanvasInstance.loadFromJSON(JSON.parse(json)).then(() => {
                rawCanvasInstance?.requestRenderAll();
                this.updateLayers();
                this.saveHistory();
            });
        }
    }

    updateLayers() {
        if (rawCanvasInstance) {
            // Fabric stores objects in bottom-up order (0 is background)
            // We usually want to show layers top-down in the UI
            const objects = rawCanvasInstance.getObjects();

            // Ensure every object has a unique ID for Svelte keying
            objects.forEach(obj => {
                // @ts-ignore - Check if object already has an ID
                if (!obj.id) {
                    // @ts-ignore - Assign a unique ID
                    obj.id = Math.random().toString(36).substr(2, 9);
                }

                // Ensure 'id' is included in object's serialization
                // In Fabric.js 6.0, we need to set it explicitly
                // @ts-ignore
                if (!obj.toObject) {
                    // @ts-ignore
                    const originalToObject = obj.toObject?.bind(obj);
                    // @ts-ignore
                    obj.toObject = function (propertiesToInclude = []) {
                        return {
                            // @ts-ignore
                            ...originalToObject?.(propertiesToInclude),
                            // @ts-ignore
                            id: this.id
                        };
                    };
                }
            });

            // Reverse for UI display (top to bottom)
            this.layers = [...objects].reverse();
        }
    }
}

export const editorState = new EditorState();

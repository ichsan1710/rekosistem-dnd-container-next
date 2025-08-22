"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";

interface Package {
  id: number;
  name: string;
  color: string;
  inContainer: boolean;
  containerPosition: { x: number; y: number } | null;
}

const PACKAGE_SIZE = 100;
const CONTAINER_PADDING = 8;

export default function HomeScreen() {
  const [packages, setPackages] = useState<Package[]>([
    {
      id: 1,
      name: "Barang 1",
      color: "red",
      inContainer: false,
      containerPosition: null,
    },
    {
      id: 2,
      name: "Barang 2",
      color: "green",
      inContainer: false,
      containerPosition: null,
    },
    {
      id: 3,
      name: "Barang 3",
      color: "blue",
      inContainer: false,
      containerPosition: null,
    },
    {
      id: 4,
      name: "Barang 4",
      color: "orange",
      inContainer: false,
      containerPosition: null,
    },
    {
      id: 5,
      name: "Barang 5",
      color: "purple",
      inContainer: false,
      containerPosition: null,
    },
  ]);

  const containerRef = useRef<HTMLDivElement>(null);
  const packagesRef = useRef(packages);
  const [dropZoneLayout, setDropZoneLayout] = useState({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  });

  // Update ref whenever packages state changes
  useEffect(() => {
    packagesRef.current = packages;
  }, [packages]);

  const updatePackagePosition = (
    id: number,
    inContainer: boolean,
    containerPosition?: { x: number; y: number },
  ) => {
    setPackages((prev) =>
      prev.map((pkg) =>
        pkg.id === id
          ? {
              ...pkg,
              inContainer,
              containerPosition: containerPosition || null,
            }
          : pkg,
      ),
    );
  };

  const findNonOverlappingPosition = useCallback(
    (
      proposedX: number,
      proposedY: number,
      draggedPackageId: number,
      containerWidth: number,
      containerHeight: number,
    ) => {
      const currentPackages = packagesRef.current;
      const otherPackages = currentPackages.filter(
        (pkg) => pkg.inContainer && pkg.id !== draggedPackageId,
      );

      let finalX = proposedX;
      let finalY = proposedY;
      const maxAttempts = 50;
      let attempts = 0;

      while (attempts < maxAttempts) {
        let hasCollision = false;

        for (const pkg of otherPackages) {
          if (pkg.containerPosition) {
            const distanceX = Math.abs(finalX - pkg.containerPosition.x);
            const distanceY = Math.abs(finalY - pkg.containerPosition.y);

            if (distanceX < PACKAGE_SIZE && distanceY < PACKAGE_SIZE) {
              hasCollision = true;

              const moveDistance = PACKAGE_SIZE + 10;
              const deltaX = finalX - pkg.containerPosition.x;
              const deltaY = finalY - pkg.containerPosition.y;

              if (Math.abs(deltaX) > Math.abs(deltaY)) {
                finalX =
                  pkg.containerPosition.x +
                  (deltaX > 0 ? moveDistance : -moveDistance);
              } else {
                finalY =
                  pkg.containerPosition.y +
                  (deltaY > 0 ? moveDistance : -moveDistance);
              }

              finalX = Math.max(
                0,
                Math.min(containerWidth - PACKAGE_SIZE, finalX),
              );
              finalY = Math.max(
                0,
                Math.min(containerHeight - PACKAGE_SIZE, finalY),
              );

              break;
            }
          }
        }

        if (!hasCollision) {
          break;
        }

        attempts++;
      }

      if (attempts >= maxAttempts) {
        const gridSize = PACKAGE_SIZE + 10;
        const cols = Math.floor(containerWidth / gridSize);
        const occupiedPositions = new Set(
          otherPackages
            .filter((pkg) => pkg.containerPosition)
            .map((pkg) => {
              const gridX = Math.floor(pkg.containerPosition!.x / gridSize);
              const gridY = Math.floor(pkg.containerPosition!.y / gridSize);
              return `${gridX},${gridY}`;
            }),
        );

        for (let row = 0; row < Math.floor(containerHeight / gridSize); row++) {
          for (let col = 0; col < cols; col++) {
            const posKey = `${col},${row}`;
            if (!occupiedPositions.has(posKey)) {
              finalX = col * gridSize;
              finalY = row * gridSize;
              return { x: finalX, y: finalY };
            }
          }
        }
      }

      return { x: finalX, y: finalY };
    },
    [],
  );

  const movePackageToContainer = useCallback(
    (dropX: number, dropY: number, draggedPackageId: number) => {
      const containerWidth = dropZoneLayout.width - CONTAINER_PADDING * 2;
      const containerHeight = dropZoneLayout.height - CONTAINER_PADDING * 2;

      const relativeX = Math.max(
        0,
        Math.min(
          containerWidth - PACKAGE_SIZE,
          dropX - dropZoneLayout.x - CONTAINER_PADDING,
        ),
      );
      const relativeY = Math.max(
        0,
        Math.min(
          containerHeight - PACKAGE_SIZE,
          dropY - dropZoneLayout.y - CONTAINER_PADDING,
        ),
      );

      const finalPosition = findNonOverlappingPosition(
        relativeX,
        relativeY,
        draggedPackageId,
        containerWidth,
        containerHeight,
      );

      updatePackagePosition(draggedPackageId, true, finalPosition);
    },
    [findNonOverlappingPosition, dropZoneLayout],
  );

  const DraggablePackage = ({ pkg }: { pkg: Package }) => {
    const [isDragging, setIsDragging] = useState(false);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const packageRef = useRef<HTMLDivElement>(null);

    const handleMouseDown = (e: React.MouseEvent) => {
      e.preventDefault();
      setIsDragging(true);

      const rect = packageRef.current?.getBoundingClientRect();
      if (rect) {
        setDragOffset({
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        });
      }
    };

    const handleMouseMove = useCallback(
      (e: MouseEvent) => {
        if (!isDragging || !packageRef.current) return;

        const packageElement = packageRef.current;
        packageElement.style.left = `${e.clientX - dragOffset.x}px`;
        packageElement.style.top = `${e.clientY - dragOffset.y}px`;
        packageElement.style.position = "fixed";
        packageElement.style.zIndex = "1000";
        packageElement.style.transform = "scale(1.1)";
      },
      [isDragging, dragOffset],
    );

    const handleMouseUp = useCallback(
      (e: MouseEvent) => {
        if (!isDragging) return;

        setIsDragging(false);

        const dropX = e.clientX;
        const dropY = e.clientY;

        // Check if dropped in container area
        const isInDropZone =
          dropX >= dropZoneLayout.x &&
          dropX <= dropZoneLayout.x + dropZoneLayout.width &&
          dropY >= dropZoneLayout.y &&
          dropY <= dropZoneLayout.y + dropZoneLayout.height;

        if (isInDropZone) {
          movePackageToContainer(dropX, dropY, pkg.id);
        } else if (pkg.inContainer) {
          updatePackagePosition(pkg.id, false);
        }
      },
      [
        isDragging,
        dropZoneLayout,
        pkg,
        movePackageToContainer,
        updatePackagePosition,
      ],
    );

    useEffect(() => {
      if (isDragging) {
        document.addEventListener("mousemove", handleMouseMove);
        document.addEventListener("mouseup", handleMouseUp);
        return () => {
          document.removeEventListener("mousemove", handleMouseMove);
          document.removeEventListener("mouseup", handleMouseUp);
        };
      }
    }, [isDragging, handleMouseMove, handleMouseUp]);

    const packageStyle: React.CSSProperties = {
      backgroundColor: pkg.color,
      position:
        pkg.inContainer && pkg.containerPosition ? "absolute" : "relative",
      left:
        pkg.inContainer && pkg.containerPosition
          ? pkg.containerPosition.x
          : "auto",
      top:
        pkg.inContainer && pkg.containerPosition
          ? pkg.containerPosition.y
          : "auto",
      cursor: "grab",
    };

    return (
      <div
        ref={packageRef}
        className="package"
        style={packageStyle}
        onMouseDown={handleMouseDown}>
        <span className="package-text">{pkg.name}</span>
      </div>
    );
  };

  const updateDropZoneLayout = useCallback(() => {
    if (containerRef.current) {
      const dropZone = containerRef.current.querySelector(
        ".drop-zone",
      ) as HTMLElement;
      if (dropZone) {
        const rect = dropZone.getBoundingClientRect();
        setDropZoneLayout({
          x: rect.left,
          y: rect.top,
          width: rect.width,
          height: rect.height,
        });
      }
    }
  }, []);

  useEffect(() => {
    updateDropZoneLayout();
    window.addEventListener("resize", updateDropZoneLayout);
    return () => window.removeEventListener("resize", updateDropZoneLayout);
  }, [updateDropZoneLayout]);

  return (
    <div className="container">
      <div className="scroll-view">
        <div
          className="content"
          ref={containerRef}>
          {/* Container Area */}
          <div className="container-area">
            <h2 className="container-title">Container</h2>
            <div className="drop-zone">
              <div className="container-packages">
                {packages
                  .filter((pkg) => pkg.inContainer)
                  .map((pkg) => (
                    <DraggablePackage
                      key={pkg.id}
                      pkg={pkg}
                    />
                  ))}
              </div>
            </div>
          </div>

          {/* Packages Area */}
          <div className="packages-area">
            <h2 className="packages-title">Available Packages</h2>
            <div className="packages-container">
              {packages
                .filter((pkg) => !pkg.inContainer)
                .map((pkg) => (
                  <DraggablePackage
                    key={pkg.id}
                    pkg={pkg}
                  />
                ))}
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .container {
          width: 600px;
          height: 300px;
          margin: 20px auto;
          border: 1px solid #ccc;
          border-radius: 8px;
          overflow: hidden;
          background-color: #f9f9f9;
        }

        .scroll-view {
          height: 100%;
          overflow-y: auto;
        }

        .content {
          padding: 8px;
          display: flex;
          flex-direction: row;
          gap: 8px;
          height: 100%;
        }

        .container-area {
          flex: 1;
          display: flex;
          flex-direction: column;
        }

        .container-title {
          font-size: 14px;
          font-weight: bold;
          margin-bottom: 4px;
          color: #333;
        }

        .drop-zone {
          flex: 1;
          border: 2px dashed #666;
          border-radius: 6px;
          position: relative;
          min-height: 200px;
        }

        .container-packages {
          position: relative;
          width: 100%;
          height: 100%;
          padding: 8px;
        }

        .packages-area {
          width: 250px;
          display: flex;
          flex-direction: column;
        }

        .packages-title {
          font-size: 14px;
          font-weight: bold;
          margin-bottom: 4px;
          color: #333;
        }

        .packages-container {
          display: flex;
          flex-direction: column;
          gap: 4px;
          flex: 1;
          overflow-y: auto;
        }

        .package {
          width: 80px;
          height: 40px;
          border-radius: 6px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
          display: flex;
          justify-content: center;
          align-items: center;
          transition: transform 0.2s ease;
          user-select: none;
          flex-shrink: 0;
        }

        .package:hover {
          transform: scale(1.05);
        }

        .package:active {
          cursor: grabbing;
        }

        .package-text {
          color: white;
          font-weight: bold;
          text-align: center;
          pointer-events: none;
          font-size: 10px;
        }
      `}</style>
    </div>
  );
}

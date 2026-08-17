describe("Runtime", function() {
    it("should have tempo as a prototype function", function() {
        expect(typeof Runtime.prototype.tempo).toBe("function");
    });
});
